import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AppError } from "../errors";
import { ADMIN_COOKIE, ADMIN_LOGIN_PATH, verifyAdminSession, type AdminSession } from "./admin-auth";
import { adminSessionSecret } from "./env";

/** Header for every /api/admin response, so nothing there is ever indexed. */
export const NO_INDEX = { "x-robots-tag": "noindex, nofollow" } as const;

const SIGNED_OUT = {
  code: "admin_signed_out",
  message: "You are not signed in to the team dashboard.",
  action: "Sign in at /admin/login and try again.",
} as const;

async function readSession(): Promise<AdminSession | null> {
  const store = await cookies();
  return verifyAdminSession(store.get(ADMIN_COOKIE)?.value, adminSessionSecret(), Math.floor(Date.now() / 1000));
}

/** For admin pages: the session, or a redirect to the sign in form. */
export async function requireAdminPage(): Promise<AdminSession> {
  const session = await readSession();
  if (!session) redirect(ADMIN_LOGIN_PATH);
  return session;
}

/** For /api/admin routes: the session, or a 401. */
export async function requireAdminRequest(): Promise<AdminSession> {
  const session = await readSession();
  if (!session) throw new AppError(401, SIGNED_OUT, { headers: NO_INDEX });
  return session;
}

/** True when the current request already carries a valid admin cookie (the login page sends such people on). */
export async function isAdmin(): Promise<boolean> {
  return (await readSession()) !== null;
}
