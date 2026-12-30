import { NextResponse } from "next/server";
import crypto from "crypto";
import { getSpotifyAuthUrl } from "@/lib/spotify";

export async function GET() {
  const state = crypto.randomBytes(16).toString("hex");
  const authUrl = getSpotifyAuthUrl(state);

  const res = NextResponse.redirect(authUrl);
  res.cookies.set("spotify_auth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return res;
}
