"use client";

import { useEffect, useState } from "react";
import { getStaffSessionInfo } from "@/lib/actions/moderation.actions";

export interface StaffSessionInfo {
  role: "admin" | "moderator" | "janitor";
  janitorBoardCodes: string[];
}

let cachedSessionPromise: Promise<StaffSessionInfo | null> | null = null;

function fetchStaffSessionOnce(): Promise<StaffSessionInfo | null> {
  if (!cachedSessionPromise) {
    cachedSessionPromise = getStaffSessionInfo().catch(() => null);
  }
  return cachedSessionPromise;
}

/**
 * Returns the active staff session (role + assigned janitor boards) if logged in,
 * cached across all PostActions instances on the page.
 */
export function useStaffSession(): StaffSessionInfo | null {
  const [session, setSession] = useState<StaffSessionInfo | null>(null);

  useEffect(() => {
    let active = true;
    fetchStaffSessionOnce().then((info) => {
      if (active) setSession(info);
    });
    return () => {
      active = false;
    };
  }, []);

  return session;
}
