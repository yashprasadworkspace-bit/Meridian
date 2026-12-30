"use client";

import type { WatchInvite } from "../hooks/useWatchSync";

export function WatchInvitePopup({
  invite,
  isDark,
  onAccept,
  onDecline,
}: {
  invite: WatchInvite | null;
  isDark: boolean;
  onAccept: (invite: WatchInvite) => void;
  onDecline: (invite: WatchInvite) => void;
}) {
  if (!invite) return null;

  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md">
      <div
        className={`rounded-3xl p-4 shadow-2xl border backdrop-blur-xl flex flex-col gap-3 ${
          isDark
            ? "bg-[#2B343B]/95 border-white/15 text-[#F2F0EC]"
            : "bg-white/95 border-[#161E2F]/10 text-[#161E2F]"
        }`}
      >
        <div className="flex flex-col">
          <span className="text-xs uppercase tracking-wider opacity-70">
            Watch Together · {invite.platform}
          </span>
          <p className="text-sm font-semibold mt-0.5">
            {invite.fromName} invited you to watch &ldquo;{invite.title}&rdquo;
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onAccept(invite)}
            className={`flex-1 rounded-full py-2 text-sm font-medium transition ${
              isDark
                ? "bg-[#B6B0A4] text-[#1B1E23] hover:opacity-90"
                : "bg-[#161E2F] text-white hover:opacity-90"
            }`}
          >
            Accept
          </button>
          <button
            onClick={() => onDecline(invite)}
            className={`flex-1 rounded-full py-2 text-sm font-medium border transition ${
              isDark
                ? "border-white/15 text-[#F2F0EC] hover:bg-white/10"
                : "border-[#161E2F]/15 text-[#161E2F] hover:bg-black/5"
            }`}
          >
            Decline
          </button>
        </div>
      </div>
    </div>
  );
}
