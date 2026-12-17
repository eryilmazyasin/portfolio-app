"use client"

import { useEffect, useRef } from "react"

import { gsap } from "@/lib/gsap"
import { getLenis, prefersReducedMotion } from "@/lib/scroll"

interface VelocityMarqueeProps {
  items: string[]
  direction?: 1 | -1
  outlined?: boolean
  baseSpeed?: number
}

/**
 * Sonsuz kayan teknoloji şeridi. Lenis'in scroll hızını okur: hızlı kaydırınca şerit hızlanır,
 * kaydırma yönüne göre yön değiştirir ve hafifçe eğilir (skew). İçerik iki kez basılıp modulo ile sarılır.
 */
export function VelocityMarquee({ items, direction = 1, outlined = false, baseSpeed = 0.045 }: VelocityMarqueeProps) {
  const trackRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const track = trackRef.current
    if (!track || prefersReducedMotion()) return

    let offset = 0
    let skew = 0
    let scrollDirection = 1
    const setX = gsap.quickSetter(track, "x", "px")
    const setSkew = gsap.quickSetter(track, "skewX", "deg")

    function tick(_time: number, deltaTime: number) {
      const half = track!.scrollWidth / 2
      const velocity = getLenis()?.velocity ?? 0
      if (velocity !== 0) scrollDirection = velocity > 0 ? 1 : -1

      const speed = (baseSpeed + Math.min(Math.abs(velocity) * 0.06, 2.2)) * scrollDirection * direction
      offset -= speed * deltaTime
      if (half > 0) offset = gsap.utils.wrap(-half, 0, offset)

      skew += (gsap.utils.clamp(-8, 8, velocity * -0.25 * direction) - skew) * 0.1
      setX(offset)
      setSkew(skew)
    }

    gsap.ticker.add(tick)
    return () => gsap.ticker.remove(tick)
  }, [baseSpeed, direction])

  const sequence = [...items, ...items]

  return (
    <div aria-hidden="true" className="flex overflow-x-clip whitespace-nowrap" data-chroma={outlined ? undefined : ""}>
      <div className="flex shrink-0 will-change-transform" ref={trackRef}>
        {sequence.map((item, index) => (
          <span
            className="flex items-center text-[clamp(3rem,9vw,9.5rem)] font-medium leading-[1.05] tracking-[-0.055em]"
            key={`${item}-${index}`}
          >
            <span className={outlined ? "text-outline" : "text-bone"}>{item}</span>
            <span className="mx-[0.45em] font-mono text-[0.5em] font-light tracking-[-0.12em] text-signal">{"//"}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
