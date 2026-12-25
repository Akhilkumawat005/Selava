import "server-only";
import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";

export interface VerifiedPrincipal {
  id: string;
  email: string;
  name: string;
  role: "customer" | "admin";
  emailVerified: boolean;
}

/**
 * Single request-credential boundary. Always derives identity from the verified
 * Better Auth session cookie—never from client-supplied user IDs or headers.
 */
export async function getRequestPrincipal(
  reqHeaders?: Headers
): Promise<VerifiedPrincipal | null> {
  const auth = getAuth();
  if (!auth) return null;

  try {
    const hdrs = reqHeaders ?? (await headers());
    const session = await auth.api.getSession({ headers: hdrs });
    if (!session?.user) return null;

    const u = session.user as {
      id: string;
      email: string;
      name: string;
      role?: string;
      emailVerified: boolean;
    };

    return {
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role === "admin" ? "admin" : "customer",
      emailVerified: Boolean(u.emailVerified),
    };
  } catch {
    return null;
  }
}

export async function requireAdminPrincipal(
  reqHeaders?: Headers
): Promise<VerifiedPrincipal | null> {
  const p = await getRequestPrincipal(reqHeaders);
  if (!p || p.role !== "admin") return null;
  return p;
}
