"use client"

import { useEffect, useRef, type ReactNode } from "react"

import { gsap } from "@/lib/gsap"
import { onIntroComplete } from "@/lib/intro"
import { prefersReducedMotion } from "@/lib/scroll"

/**
 * Navbar intro sonrası yukarıdan süzülür; aşağı kaydırırken gizlenip yukarı kaydırınca geri gelir.
 * mix-blend-difference sayesinde hangi zeminin üstünde olursa olsun okunur kalır.
 */
export function NavbarShell({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const header = ref.current
    if (!header || prefersReducedMotion()) return

    gsap.set(header, { yPercent: -100, opacity: 0 })
    const unsubscribe = onIntroComplete(() => {
      gsap.to(header, { yPercent: 0, opacity: 1, duration: 1.4, ease: "expo.out", delay: 0.6 })
    })

    let lastY = window.scrollY
    let isHidden = false

    function handleScroll() {
      const y = window.scrollY
      const delta = y - lastY
      // Lenis her karede küçük adımlarla kaydırdığı için yön, eşik aşılana kadar biriken farktan okunur.
      if (Math.abs(delta) < 8) return
      lastY = y

      const shouldHide = delta > 0 && y > 160
      if (shouldHide === isHidden) return
      isHidden = shouldHide
      gsap.to(header, { yPercent: shouldHide ? -110 : 0, duration: 0.8, ease: "expo.out" })
    }

    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => {
      unsubscribe()
      window.removeEventListener("scroll", handleScroll)
    }
  }, [])

  return (
    <header
      className="pointer-events-none fixed inset-x-0 top-0 z-50 px-5 text-white mix-blend-difference sm:px-8"
      ref={ref}
    >
      {children}
    </header>
  )
}
