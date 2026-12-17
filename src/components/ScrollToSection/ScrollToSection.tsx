"use client"

import type { MouseEvent } from "react"

import type { ScrollToSectionProps } from "@/components/ScrollToSection/ScrollToSection.types"
import { getLenis, prefersReducedMotion } from "@/lib/scroll"

export function ScrollToSection({
  onClick,
  scrollBehavior = "smooth",
  targetId,
  ...buttonProps
}: ScrollToSectionProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    onClick?.(event)

    if (event.defaultPrevented) return

    const target = document.getElementById(targetId)
    if (!target) return

    // Smooth scroll aktifse Lenis'in kendi easing'iyle kayar; böylece GSAP sahneleri senkron kalır.
    const lenis = getLenis()
    if (lenis) {
      lenis.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) })
      return
    }

    // Hareket azaltma tercihi olan kullanıcılar için animasyonsuz geçiş yapılır.
    target.scrollIntoView({
      behavior: prefersReducedMotion() ? "auto" : scrollBehavior,
      block: "start",
    })
  }

  return <button {...buttonProps} onClick={handleClick} type="button" />
}
