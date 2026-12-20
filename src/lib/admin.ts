import { createClient as createSupabaseClient, type User } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export const ADMIN_USER_ID = (
  process.env.ADMIN_USER_ID || "9bb9ad84-710f-419e-a84c-f3b8ef78931b"
).trim();

/**
 * Service-role Supabase client for server-side admin operations.
 * Only call AFTER `requireAdmin()` succeeds.
 */
export function createAdminSupabaseClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  }
  return createSupabaseClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export type RequireAdminResult =
  | {
      ok: true;
      user: User;
      adminDb: ReturnType<typeof createAdminSupabaseClient>;
    }
  | {
      ok: false;
      response: NextResponse;
    };

/**
 * Strictly verifies that the caller is authenticated AND matches `ADMIN_USER_ID`.
 */
export async function requireAdmin(): Promise<RequireAdminResult> {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Unauthorized — please sign in as admin." },
        { status: 401 }
      ),
    };
  }

  if (user.id !== ADMIN_USER_ID) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden — this account does not have admin access." },
        { status: 403 }
      ),
    };
  }

  return {
    ok: true,
    user,
    adminDb: createAdminSupabaseClient(),
  };
}
