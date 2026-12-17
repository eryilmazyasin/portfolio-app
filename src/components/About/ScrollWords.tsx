"use client"

import { useEffect, useRef } from "react"

import { gsap } from "@/lib/gsap"
import type { AccentWord } from "@/lib/accent"
import { prefersReducedMotion } from "@/lib/scroll"

interface ScrollWordsProps {
  words: AccentWord[]
}

/** Uzun manifesto metnini, kullanıcı kaydırdıkça kelime kelime karanlıktan aydınlığa çıkarır. */
export function ScrollWords({ words }: ScrollWordsProps) {
  const rootRef = useRef<HTMLParagraphElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      gsap.fromTo(
        "[data-word]",
        { opacity: 0.12 },
        {
          opacity: 1,
          ease: "none",
          stagger: 0.1,
          scrollTrigger: { trigger: root, start: "top 78%", end: "bottom 45%", scrub: 0.6 },
        }
      )
    }, root)

    return () => ctx.revert()
  }, [])

  return (
    <p
      className="text-balance text-[clamp(1.9rem,4.4vw,4.4rem)] font-medium leading-[1.08] tracking-[-0.045em] text-bone"
      data-chroma
      ref={rootRef}
    >
      {words.map(({ word, accent, attached }, index) => (
        <span key={`${word}-${index}`}>
          {index > 0 && !attached ? " " : null}
          <span className={accent ? "accent-code text-signal" : undefined} data-word>
            {word}
          </span>
        </span>
      ))}
    </p>
  )
}
