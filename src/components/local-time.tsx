"use client";

import { useSyncExternalStore } from "react";
import { siteConfig } from "@/lib/site-config";

const formatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: siteConfig.timeZone,
});

function subscribe(onChange: () => void) {
  const id = window.setInterval(onChange, 15_000);
  return () => window.clearInterval(id);
}

function getSnapshot() {
  return formatter.format(new Date());
}

function getServerSnapshot() {
  return null;
}

/** Live clock in the owner's time zone. Renders a placeholder on the server. */
export function LocalTime({ className }: { className?: string }) {
  const time = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return (
    <span className={className}>
      <time className="tabular-nums">{time ?? "--:--"}</time>{" "}
      {siteConfig.timeZoneLabel}
    </span>
  );
}
