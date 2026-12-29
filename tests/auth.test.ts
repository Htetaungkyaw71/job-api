import { describe, it, expect, vi, beforeEach } from "vitest";
import express from "express";
import request from "supertest";
import bcrypt from "bcryptjs";
import authRouter from "../src/routes/auth/index.js";
import { hidePasswordInReplies } from "../lib/hidePassword.js";

vi.hoisted(() => {
  process.env.JWT_SECRET = "test-only-secret";
});

const db = vi.hoisted(() => ({
  user: { findFirst: vi.fn(), create: vi.fn() },
}));
const otp = vi.hoisted(() => ({
  verifyOTP: vi.fn(),
  generateAndSaveOTP: vi.fn(),
}));

vi.mock("../lib/prisma.js", () => ({ prisma: db }));
vi.mock("../src/services/otpService.js", () => otp);
vi.mock("../src/services/emailService.js", () => ({
  sendSignupEmail: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
}));

function makeApp() {
  const app = express();
  app.use(express.json());
  hidePasswordInReplies(app);
  app.use("/auth", authRouter);
  return app;
}

beforeEach(() => vi.resetAllMocks());

describe("sign-up role", () => {
  it("rejects ADMIN at /verify-otp", async () => {
    const res = await request(makeApp()).post("/auth/verify-otp").send({
      email: "a@example.com",
      code: "123456",
      password: "Str0ng!Passw0rd",
      role: "ADMIN",
    });

    expect(res.status).toBe(400);
    expect(otp.verifyOTP).not.toHaveBeenCalled();
    expect(db.user.create).not.toHaveBeenCalled();
  });
});

describe("password hash", () => {
  it("is not in the login reply", async () => {
    const hash = await bcrypt.hash("Str0ng!Passw0rd", 4);
    db.user.findFirst.mockResolvedValue({
      id: "1",
      email: "a@example.com",
      password: hash,
      role: "CANDIDATE",
      createdAt: new Date(),
    });

    const res = await request(makeApp())
      .post("/auth/login")
      .send({ email: "a@example.com", password: "Str0ng!Passw0rd" });

    expect(res.status).toBe(200);
    expect(res.text).not.toContain(hash);
  });

  it("is removed from nested objects in any reply", async () => {
    const app = makeApp();
    app.get("/nested", (_req, res) => {
      res.json({ applications: [{ user: { id: "1", password: "HASH" } }] });
    });

    const res = await request(app).get("/nested");

    expect(res.body).toEqual({ applications: [{ user: { id: "1" } }] });
  });
});
