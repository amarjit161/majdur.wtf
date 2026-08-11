"use client";

import { useEffect, useState } from "react";
import { supabase, ROOM_CHANNEL } from "@/lib/supabase";
import { getOrCreateAnonId } from "@/lib/utils";

/** Real online-user count via Supabase Realtime Presence. Falls back to a
 * single local listener (yourself) when Supabase isn't configured, so the
 * UI never has to hardcode a fake number. */
export function usePresence(): number {
  const [count, setCount] = useState(1);

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    const anonId = getOrCreateAnonId();
    const channel = client.channel(ROOM_CHANNEL, {
      config: { presence: { key: anonId } },
    });

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        setCount(Math.max(1, Object.keys(state).length));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await channel.track({ joinedAt: new Date().toISOString() });
        }
      });

    return () => {
      client.removeChannel(channel);
    };
  }, []);

  return count;
}
