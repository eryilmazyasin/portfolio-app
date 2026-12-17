"use client"

import { useEffect, useRef, useState } from "react"
import { Check, Copy, Mail } from "lucide-react"
import { useTranslations } from "next-intl"

import { RollText } from "@/components/motion/RollText"

const CONTACT_EMAIL = "info@yasineryilmaz.com"

export function EmailContact() {
  const t = useTranslations("Contact")
  const [isCopied, setIsCopied] = useState(false)
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
    }
  }, [])

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL)
      setIsCopied(true)

      // Art arda tıklamalarda yalnızca son geri bildirim zamanlayıcısını aktif tutar.
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current)
      resetTimerRef.current = setTimeout(() => setIsCopied(false), 2000)
    } catch (error) {
      console.error("Failed to copy email address:", error)
    }
  }

  return (
    <div className="flex flex-col items-start gap-3">
      <a
        className="roll-trigger inline-flex items-center gap-2 text-[clamp(1.25rem,2vw,1.6rem)] font-medium tracking-[-0.03em] text-bone"
        href={`mailto:${CONTACT_EMAIL}`}
      >
        <Mail aria-hidden="true" className="size-5 text-signal" />
        <RollText text={CONTACT_EMAIL} />
      </a>

      <button
        aria-label={isCopied ? t("emailCopied") : t("copyEmail")}
        className="inline-flex h-9 items-center gap-2 rounded-full border border-line px-4 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-bone/80 transition-colors duration-300 hover:border-bone/40 hover:text-bone"
        onClick={handleCopy}
        type="button"
      >
        {isCopied ? (
          <Check aria-hidden="true" className="size-3.5 text-signal" />
        ) : (
          <Copy aria-hidden="true" className="size-3.5" />
        )}
        {isCopied ? t("emailCopied") : t("copyEmail")}
      </button>
    </div>
  )
}
