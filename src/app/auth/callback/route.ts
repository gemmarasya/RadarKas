import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Sanitasi path redirect agar hanya mengizinkan path internal relatif. */
function getSafeNextPath(nextParam: string | null): string {
  if (!nextParam || !nextParam.startsWith("/") || nextParam.startsWith("//")) {
    return "/dashboard";
  }
  return nextParam;
}

/**
 * Callback OAuth (Sign in with Google) lewat Supabase Auth.
 * Pengguna baru otomatis mendapat 12 kategori bawaan dari trigger DB
 * `on_auth_user_created` (`0002_seed_categories.sql`).
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const nextPath = getSafeNextPath(searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=oauth_missing_code`);
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(`${origin}/login?error=oauth_failed`);
  }

  return NextResponse.redirect(`${origin}${nextPath}`);
}
