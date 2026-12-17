"use client"

import { useEffect } from "react"

import { gsap, ScrollTrigger, SplitText } from "@/lib/gsap"
import { prefersReducedMotion } from "@/lib/scroll"

/**
 * Server Component'lerin yalnızca data-* attribute'larıyla scroll animasyonu almasını sağlar:
 * - data-split: başlık satırları maskeli şekilde aşağıdan gelir
 * - data-reveal: öğe yumuşakça yukarı süzülür
 * - data-rule: yatay çizgi soldan sağa çizilir
 */
export function Reveals() {
  useEffect(() => {
    if (prefersReducedMotion()) return

    const splits: SplitText[] = []

    const ctx = gsap.context(() => {
      document.querySelectorAll<HTMLElement>("[data-split]").forEach((element) => {
        const split = SplitText.create(element, {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          linesClass: "split-line",
          onSplit(self) {
            return gsap.from(self.lines, {
              yPercent: 160,
              rotate: 2,
              duration: 1.25,
              ease: "expo.out",
              stagger: 0.09,
              scrollTrigger: { trigger: element, start: "top 88%", once: true },
            })
          },
        })
        splits.push(split)
      })

      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((element) => {
        const delay = Number(element.dataset.revealDelay ?? 0)
        gsap.from(element, {
          y: 48,
          opacity: 0,
          duration: 1.2,
          delay,
          ease: "expo.out",
          scrollTrigger: { trigger: element, start: "top 90%", once: true },
        })
      })

      gsap.utils.toArray<HTMLElement>("[data-rule]").forEach((element) => {
        gsap.from(element, {
          scaleX: 0,
          transformOrigin: "left center",
          duration: 1.6,
          ease: "expo.inOut",
          scrollTrigger: { trigger: element, start: "top 92%", once: true },
        })
      })
    })

    // Fontlar yüklendikten sonra satır kırılımları değişebileceği için trigger konumları tazelenir.
    document.fonts?.ready.then(() => ScrollTrigger.refresh())

    return () => {
      splits.forEach((split) => split.revert())
      ctx.revert()
    }
  }, [])

  return null
}
