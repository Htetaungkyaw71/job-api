import type { Express } from "express";

export function hidePasswordInReplies(app: Express) {
  app.set("json replacer", (key: string, value: unknown) =>
    key === "password" ? undefined : value,
  );
}
