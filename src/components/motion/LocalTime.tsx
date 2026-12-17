"use client"

import { useSyncExternalStore } from "react"

const formatter = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
  timeZone: "Europe/Istanbul",
})

function subscribe(onTick: () => void) {
  const interval = window.setInterval(onTick, 1000)
  return () => window.clearInterval(interval)
}

const getSnapshot = () => formatter.format(new Date())
// Sunucuda saat basılmaz; hydration uyuşmazlığı yerine istemci ilk karede gerçek saati yazar.
const getServerSnapshot = () => null

/** İstanbul yerel saatini saniye saniye gösterir. */
export function LocalTime({ className }: { className?: string }) {
  const time = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  return <time className={`tabular-nums ${className ?? ""}`}>{time ?? "--:--:--"}</time>
}
