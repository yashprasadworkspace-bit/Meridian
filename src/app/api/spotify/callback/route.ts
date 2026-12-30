import { NextRequest, NextResponse } from "next/server";
import { exchangeCodeForTokens } from "@/lib/spotify";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  const storedState = req.cookies.get("spotify_auth_state")?.value;

  const baseUrl = new URL(process.env.SPOTIFY_REDIRECT_URI || req.nextUrl.origin).origin;

  if (!code || !state || !storedState || state !== storedState) {
    return NextResponse.redirect(`${baseUrl}/?spotify=error`);
  }

  try {
    const tokens = await exchangeCodeForTokens(code);
    const res = NextResponse.redirect(`${baseUrl}/?spotify=connected`);
    const isProd = process.env.NODE_ENV === "production";

    res.cookies.set("spotify_access_token", tokens.access_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: tokens.expires_in,
    });
    res.cookies.set("spotify_refresh_token", tokens.refresh_token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    res.cookies.delete("spotify_auth_state");
    return res;
  } catch {
    return NextResponse.redirect(`${baseUrl}/?spotify=error`);
  }
}
