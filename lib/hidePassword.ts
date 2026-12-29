import type { Express } from "express";

// Safety net: drops any "password" key, however deeply nested, from res.json()
export function hidePasswordInReplies(app: Express) {
  app.set("json replacer", (key: string, value: unknown) =>
    key === "password" ? undefined : value,
  );
}
