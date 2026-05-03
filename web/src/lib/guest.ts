import { cookies } from "next/headers";
import crypto from "crypto";

const COOKIE = "iuk_guest";

export function getOrCreateGuestId() {
  const c = cookies();
  let id = c.get(COOKIE)?.value;
  if (!id) {
    id = crypto.randomUUID();
    c.set(COOKIE, id, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 90,
      path: "/",
    });
  }
  return id;
}

export function getGuestId() {
  return cookies().get(COOKIE)?.value ?? null;
}
