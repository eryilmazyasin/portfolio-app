"use client"

import { useEffect } from "react"
import Lenis from "lenis"

import { gsap, ScrollTrigger } from "@/lib/gsap"
import { isIntroComplete, onIntroComplete } from "@/lib/intro"
import { prefersReducedMotion, setLenis } from "@/lib/scroll"

/**
 * Lenis'i GSAP ticker'ına bağlar: ScrollTrigger ve smooth scroll aynı frame'de güncellenir,
 * böylece pinlenen bölümler ve scrub animasyonları titremeden çalışır.
 */
export function SmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return

    if (!isIntroComplete()) {
      // Preloader açılışında sayfa her zaman en üstten başlar.
      window.history.scrollRestoration = "manual"
      window.scrollTo(0, 0)
    }

    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, autoRaf: false })
    setLenis(lenis)

    if (!isIntroComplete()) lenis.stop()
    const unsubscribe = onIntroComplete(() => lenis.start())

    lenis.on("scroll", ScrollTrigger.update)

    function update(time: number) {
      lenis.raf(time * 1000)
    }

    gsap.ticker.add(update)
    gsap.ticker.lagSmoothing(0)

    return () => {
      unsubscribe()
      gsap.ticker.remove(update)
      lenis.destroy()
      setLenis(null)
    }
  }, [])

  return null
}
