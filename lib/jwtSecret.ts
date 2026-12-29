import "dotenv/config";

export function requireJwtSecret(value: string | undefined): string {
  if (!value || !value.trim()) {
    throw new Error(
      "JWT_SECRET is missing. Set it before starting the server.",
    );
  }
  return value;
}

// Runs on import, so the server stops at startup
export const JWT_SECRET = requireJwtSecret(process.env.JWT_SECRET);
