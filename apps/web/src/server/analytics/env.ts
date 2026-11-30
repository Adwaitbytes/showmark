import "server-only";

import { z } from "zod";
import { ConfigError } from "../env";
import { AppError } from "../errors";

// The three analytics secrets. Read here and nowhere else; errors name the variable and the rule, never the value.

function read(name: string): string | undefined {
  const raw = process.env[name]?.trim();
  return raw ? raw : undefined;
}

function parse(name: string, schema: z.ZodType<string>, rule: string): string | null {
  const raw = read(name);
  if (raw === undefined) return null;
  const result = schema.safeParse(raw);
  if (!result.success) throw new ConfigError(name, rule);
  return result.data;
}

const ADMIN_OFF = {
  code: "admin_not_configured",
  message: "The team dashboard is switched off on this server.",
  action: "Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET, then redeploy.",
} as const;

/** The dashboard password. At least 12 characters. */
export function adminPassword(): string {
  const value = parse("ADMIN_PASSWORD", z.string().min(12), "must be at least 12 characters");
  if (!value) throw new AppError(503, ADMIN_OFF);
  return value;
}

/** HMAC key for the `sm_admin` cookie. At least 32 characters. */
export function adminSessionSecret(): string {
  const value = parse("ADMIN_SESSION_SECRET", z.string().min(32), "must be at least 32 characters");
  if (!value) throw new AppError(503, ADMIN_OFF);
  return value;
}

/** Salt for the daily IP hash, or null when analytics collection is not configured. */
export function analyticsSalt(): string | null {
  return parse("ANALYTICS_SALT", z.string().min(16), "must be at least 16 characters");
}
