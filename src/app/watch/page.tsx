"use client";

import { useEffect, useState } from "react";
import { useWatchSync, type WatchInvite } from "../../hooks/useWatchSync";
import { WatchInvitePopup } from "../../components/WatchInvitePopup";
import { WatchPlatformBar } from "../../components/WatchPlatformBar";
import { readStoredMeridianProfile } from "../../components/WelcomeOnboarding";

function extractYouTubeId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, "");
    if (host === "youtu.be") return url.pathname.slice(1).split("/")[0] || null;
    if (host.includes("youtube.com")) {
      if (url.pathname === "/watch") return url.searchParams.get("v");
      if (url.pathname.startsWith("/embed/")) return url.pathname.split("/embed/")[1]?.split("/")[0] || null;
      if (url.pathname.startsWith("/shorts/")) return url.pathname.split("/shorts/")[1]?.split("/")[0] || null;
      if (url.pathname.startsWith("/live/")) return url.pathname.split("/live/")[1]?.split("/")[0] || null;
    }
  } catch {
    return null;
  }
  return null;
}

export default function WatchTogetherPage() {
  const [roomId, setRoomId] = useState("");
  const [userName, setUserName] = useState(() => readStoredMeridianProfile()?.userName ?? "");
  const [userId] = useState(() => `user-${Math.random().toString(36).slice(2, 8)}`);

  const [urlInput, setUrlInput] = useState("");
  const [videoId, setVideoId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);

  const { lastEvent, incomingInvite, sendSync, sendInvite, respondInvite } = useWatchSync(
    roomId || userId,
    userId,
    userName
  );

  useEffect(() => {
    if (!lastEvent?.startAt) return;
    const timer = setInterval(() => {
      const remaining = Math.ceil((lastEvent.startAt! - Date.now()) / 1000);
      if (remaining > 0) {
        setCountdown(remaining);
      } else {
        setCountdown(0);
        clearInterval(timer);
        setTimeout(() => setCountdown(null), 1500);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [lastEvent]);

  const handleLoadYouTube = () => {
    if (!roomId.trim()) {
      setError("Enter a room ID before starting a shared session.");
      return;
    }
    const id = extractYouTubeId(urlInput);
    if (!id) {
      setError("Paste a valid YouTube link (watch, youtu.be, or shorts).");
      return;
    }
    setError(null);
    setVideoId(id);
    sendInvite("youtube", "YouTube Watch Session", urlInput);
  };

  const handleAcceptInvite = (invite: WatchInvite) => {
    respondInvite(invite.inviteId, true);
    if (invite.platform === "youtube") {
      const id = extractYouTubeId(invite.url);
      if (id) {
        setUrlInput(invite.url);
        setVideoId(id);
      }
    } else {
      window.open(invite.url, "_blank", "noopener,noreferrer");
    }
  };

  const handleStartCountdown = () => {
    if (!roomId.trim()) {
      setError("Enter a room ID before starting a shared session.");
      return;
    }
    if (!videoId) {
      setError("Add a video link before starting playback.");
      return;
    }
    const startAt = Date.now() + 3000;
    sendSync("play", 0, "netflix", startAt);
    const timer = setInterval(() => {
      const remaining = Math.ceil((startAt - Date.now()) / 1000);
      if (remaining > 0) setCountdown(remaining);
      else {
        setCountdown(0);
        clearInterval(timer);
        setTimeout(() => setCountdown(null), 1500);
      }
    }, 100);
  };

  return (
    <main className="min-h-screen bg-[#1B1E23] text-[#F2F0EC] p-4 sm:p-6 flex flex-col items-center">
      <WatchInvitePopup
        invite={incomingInvite}
        isDark={true}
        onAccept={handleAcceptInvite}
        onDecline={(invite) => respondInvite(invite.inviteId, false)}
      />

      <div className="w-full max-w-3xl flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Meridian Watch Together</h1>
            <p className="text-xs text-[#B6B0A4]">
              In-app YouTube sync · OTT app redirect + 3-2-1 countdown
            </p>
          </div>

          <div className="flex items-center gap-2">
            <input
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Your name"
              className="w-28 rounded-full px-3 py-1.5 text-xs bg-[#2B343B] border border-white/10 outline-none"
            />
            <input
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              placeholder="Room ID"
              className="w-36 rounded-full px-3 py-1.5 text-xs bg-[#2B343B] border border-white/10 outline-none"
            />
          </div>
        </div>

        <WatchPlatformBar
          isDark={true}
          urlInput={urlInput}
          onSelectYouTube={handleLoadYouTube}
          onLaunchOtt={(platform, targetUrl, title) => {
            if (!roomId.trim()) {
              setError("Enter a room ID before starting a shared session.");
              return;
            }
            sendInvite(platform, title, targetUrl);
          }}
        />

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="url"
            value={urlInput}
            onChange={(e) => setUrlInput(e.target.value)}
            placeholder="Paste YouTube, Netflix, Prime, or Hotstar link..."
            className="flex-1 rounded-full px-4 py-2.5 text-sm bg-[#2B343B] border border-white/10 outline-none"
          />
          <button
            onClick={handleStartCountdown}
            className="shrink-0 rounded-full px-5 py-2.5 text-sm font-medium bg-[#B6B0A4] text-[#1B1E23] hover:opacity-90 transition"
          >
            3-2-1 Sync Start
          </button>
        </div>

        {error && <p className="text-xs text-rose-400 px-2">{error}</p>}

        {countdown !== null && (
          <div className="rounded-2xl py-4 text-center bg-[#2B343B] border border-white/15">
            <span className="text-3xl font-bold tracking-widest">
              {countdown === 0 ? "PLAY NOW!" : countdown}
            </span>
          </div>
        )}

        <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black">
          {videoId ? (
            <iframe
              key={videoId}
              src={`https://www.youtube-nocookie.com/embed/${videoId}?enablejsapi=1&rel=0&modestbranding=1&playsinline=1`}
              title="Watch Together Player"
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <p className="text-sm text-[#B6B0A4]">Add a video link to start watching</p>
          )}
        </div>
      </div>
    </main>
  );
}
