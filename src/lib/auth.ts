import { createHash } from "crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "cw_admin";

export function adminToken(): string {
  return createHash("sha256")
    .update("cw-admin-v1:" + (process.env.ADMIN_PASSWORD || ""))
    .digest("hex");
}

export function isAdmin(): boolean {
  return cookies().get(ADMIN_COOKIE)?.value === adminToken();
}
