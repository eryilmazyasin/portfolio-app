"use client"

import { useEffect, useRef } from "react"

import { onIntroComplete } from "@/lib/intro"
import { hasFinePointer, prefersReducedMotion } from "@/lib/scroll"

const GLYPHS = "ABCDEFGHIJKLMNOPRSTUVYZ0123456789#%&*+=/<>"
const DURATION = 900

interface ScrambleProps {
  text: string
  className?: string
  /** Intro bittikten sonra ne kadar gecikmeyle çözüleceği (ms). */
  delay?: number
}

/**
 * Mono etiketleri rastgele glifler arasından "deşifre ederek" yazar. Intro sonunda bir kez,
 * sonra hover'da yeniden oynar. Ekran okuyucular yalnızca gerçek metni duyar.
 */
export function Scramble({ text, className, delay = 0 }: ScrambleProps) {
  const visualRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const visual = visualRef.current
    if (!visual || prefersReducedMotion()) return

    const chars = Array.from(text)
    let frameId = 0
    let timeoutId = 0

    function run() {
      cancelAnimationFrame(frameId)
      // Her harf soldan sağa doğru, hafif rastgele bir zamanda kilitlenir.
      const lockAt = chars.map((_, index) => (index / chars.length) * 0.7 + Math.random() * 0.3)
      const start = performance.now()

      function frame(now: number) {
        const progress = Math.min(1, (now - start) / DURATION)
        visual!.textContent = chars
          .map((char, index) => {
            if (char === " " || progress >= lockAt[index]) return char
            return GLYPHS[Math.floor(Math.random() * GLYPHS.length)]
          })
          .join("")
        if (progress < 1) frameId = requestAnimationFrame(frame)
      }

      frameId = requestAnimationFrame(frame)
    }

    const unsubscribe = onIntroComplete(() => {
      timeoutId = window.setTimeout(run, delay)
    })

    const trigger = visual.parentElement
    const canHover = hasFinePointer()
    if (canHover) trigger?.addEventListener("pointerenter", run)

    return () => {
      unsubscribe()
      cancelAnimationFrame(frameId)
      window.clearTimeout(timeoutId)
      if (canHover) trigger?.removeEventListener("pointerenter", run)
      visual.textContent = text
    }
  }, [delay, text])

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" ref={visualRef}>
        {text}
      </span>
    </span>
  )
}
