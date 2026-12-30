"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export type WatchPlatform = "youtube" | "netflix" | "prime" | "hotstar";

export type WatchInvite = {
  inviteId: string;
  fromUserId: string;
  fromName: string;
  platform: WatchPlatform;
  title: string;
  url: string;
  sentAt: number;
};

export type WatchSyncEvent = {
  action: "play" | "pause" | "seek";
  currentTime: number;
  platform: WatchPlatform;
  senderId: string;
  sentAt: number;
  startAt?: number;
};

export function useWatchSync(roomId: string, userId: string, userName: string) {
  const [lastEvent, setLastEvent] = useState<WatchSyncEvent | null>(null);
  const [incomingInvite, setIncomingInvite] = useState<WatchInvite | null>(null);
  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    const channel = supabase.channel(`watch-sync:${roomId}`, {
      config: { broadcast: { self: false } },
    });

    channel
      .on("broadcast", { event: "sync" }, ({ payload }) => {
        setLastEvent(payload as WatchSyncEvent);
      })
      .on("broadcast", { event: "invite" }, ({ payload }) => {
        setIncomingInvite(payload as WatchInvite);
      })
      .on("broadcast", { event: "invite_response" }, ({ payload }) => {
        console.log("Watch invite response:", payload);
      })
      .subscribe();

    channelRef.current = channel;
    return () => {
      supabase.removeChannel(channel);
    };
  }, [roomId]);

  const sendSync = (
    action: WatchSyncEvent["action"],
    currentTime: number,
    platform: WatchPlatform,
    startAt?: number
  ) => {
    channelRef.current?.send({
      type: "broadcast",
      event: "sync",
      payload: {
        action,
        currentTime,
        platform,
        senderId: userId,
        sentAt: Date.now(),
        startAt,
      } satisfies WatchSyncEvent,
    });
  };

  const sendInvite = (platform: WatchPlatform, title: string, url: string) => {
    channelRef.current?.send({
      type: "broadcast",
      event: "invite",
      payload: {
        inviteId: crypto.randomUUID(),
        fromUserId: userId,
        fromName: userName,
        platform,
        title,
        url,
        sentAt: Date.now(),
      } satisfies WatchInvite,
    });
  };

  const respondInvite = (inviteId: string, accepted: boolean) => {
    channelRef.current?.send({
      type: "broadcast",
      event: "invite_response",
      payload: { inviteId, userId, userName, accepted },
    });
    setIncomingInvite(null);
  };

  return {
    lastEvent,
    incomingInvite,
    sendSync,
    sendInvite,
    respondInvite,
  };
}
