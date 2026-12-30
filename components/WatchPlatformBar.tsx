"use client";

import type { WatchPlatform } from "../hooks/useWatchSync";

const PLATFORMS: {
  id: WatchPlatform;
  name: string;
  badge: string;
  homeUrl: string;
}[] = [
  { id: "youtube", name: "YouTube", badge: "In-App Sync", homeUrl: "https://www.youtube.com" },
  { id: "netflix", name: "Netflix", badge: "App Redirect", homeUrl: "https://www.netflix.com" },
  { id: "prime", name: "Prime Video", badge: "App Redirect", homeUrl: "https://www.primevideo.com" },
  { id: "hotstar", name: "Hotstar", badge: "App Redirect", homeUrl: "https://www.hotstar.com" },
];

export function WatchPlatformBar({
  isDark,
  urlInput,
  onSelectYouTube,
  onLaunchOtt,
}: {
  isDark: boolean;
  urlInput: string;
  onSelectYouTube: () => void;
  onLaunchOtt: (platform: WatchPlatform, targetUrl: string, title: string) => void;
}) {
  const handleClick = (p: (typeof PLATFORMS)[number]) => {
    if (p.id === "youtube") {
      onSelectYouTube();
      return;
    }

    const targetUrl = urlInput.trim() || p.homeUrl;
    onLaunchOtt(p.id, targetUrl, `${p.name} Watch Session`);
    window.open(targetUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 w-full">
      {PLATFORMS.map((p) => (
        <button
          key={p.id}
          onClick={() => handleClick(p)}
          className={`flex flex-col items-start rounded-2xl p-3 border text-left transition active:scale-95 ${
            isDark
              ? "bg-[#2B343B]/90 border-white/10 text-[#F2F0EC] hover:bg-[#525E66]/60"
              : "bg-white/85 border-[#161E2F]/10 text-[#161E2F] hover:bg-white"
          }`}
        >
          <span className="text-sm font-semibold">{p.name}</span>
          <span
            className={`text-[11px] mt-0.5 ${
              isDark ? "text-[#B6B0A4]" : "text-[#384358]"
            }`}
          >
            {p.badge}
          </span>
        </button>
      ))}
    </div>
  );
}
