import { NextRequest, NextResponse } from "next/server";
import { getCurrentlyPlaying, refreshAccessToken } from "@/lib/spotify";

export async function GET(req: NextRequest) {
  let accessToken = req.cookies.get("spotify_access_token")?.value;
  const refreshToken = req.cookies.get("spotify_refresh_token")?.value;

  if (!accessToken && !refreshToken) {
    return NextResponse.json({ connected: false, isPlaying: false, track: null });
  }

  let newAccessToken: string | null = null;
  let newExpiresIn = 3600;

  if (!accessToken && refreshToken) {
    try {
      const refreshed = await refreshAccessToken(refreshToken);
      accessToken = refreshed.access_token;
      newAccessToken = refreshed.access_token;
      newExpiresIn = refreshed.expires_in;
    } catch {
      return NextResponse.json({ connected: false, isPlaying: false, track: null });
    }
  }

  let result = await getCurrentlyPlaying(accessToken!);

  if (result.status === 401 && refreshToken) {
    try {
      const refreshed = await refreshAccessToken(refreshToken);
      accessToken = refreshed.access_token;
      newAccessToken = refreshed.access_token;
      newExpiresIn = refreshed.expires_in;
      result = await getCurrentlyPlaying(accessToken);
    } catch {
      return NextResponse.json({ connected: false, isPlaying: false, track: null });
    }
  }

  const res = NextResponse.json({
    connected: true,
    isPlaying: Boolean(result.track),
    track: result.track,
  });

  if (newAccessToken) {
    res.cookies.set("spotify_access_token", newAccessToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: newExpiresIn,
    });
  }

  return res;
}
