import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const callback = new URL("/auth/callback", url.origin);
  callback.searchParams.set("next", "/seguimientos/index.html#datos");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callback.toString(), queryParams: { prompt: "select_account" } },
  });
  if (error || !data.url) {
    const fallback = new URL("/seguimientos/index.html", url.origin);
    fallback.searchParams.set("authError", "google_not_available");
    fallback.hash = "datos";
    return NextResponse.redirect(fallback);
  }
  return NextResponse.redirect(data.url);
}
