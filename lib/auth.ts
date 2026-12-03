import { cookies } from "next/headers";
import { getUserById } from "@/lib/users";
import { readSessionToken, SESSION_COOKIE, type SessionUser } from "@/lib/session";

export async function getSession(): Promise<SessionUser | null> {
  const jar = await cookies();
  const session = await readSessionToken(jar.get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = getUserById(session.id);
  if (!user || user.role !== session.role) return null;
  return {
    id: user.id,
    username: user.username,
    displayName: user.displayName,
    role: user.role,
  };
}
