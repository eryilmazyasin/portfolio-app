"use client"

import { useEffect, useRef } from "react"

import { gsap } from "@/lib/gsap"
import { hasFinePointer, prefersReducedMotion } from "@/lib/scroll"

const INTERACTIVE_SELECTOR = "a, button, [role='button'], summary, label, select"

/**
 * İki katmanlı özel imleç: nokta imleci birebir takip eder, halka gecikmeyle süzülür.
 * data-cursor="view" ve data-cursor-label taşıyan öğelerde halka büyüyüp etiket gösterir.
 */
export function Cursor() {
  const dotRef = useRef<HTMLDivElement>(null)
  const ringRef = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const dot = dotRef.current
    const ring = ringRef.current
    const label = labelRef.current
    if (!dot || !ring || !label || !hasFinePointer() || prefersReducedMotion()) return

    document.documentElement.classList.add("has-cursor")

    const dotX = gsap.quickTo(dot, "x", { duration: 0.08, ease: "power3" })
    const dotY = gsap.quickTo(dot, "y", { duration: 0.08, ease: "power3" })
    const ringX = gsap.quickTo(ring, "x", { duration: 0.5, ease: "power3" })
    const ringY = gsap.quickTo(ring, "y", { duration: 0.5, ease: "power3" })

    let isVisible = false
    let currentMode = "default"

    function setMode(mode: string, text = "") {
      if (mode === currentMode && label!.textContent === text) return
      currentMode = mode
      label!.textContent = text

      const scale = mode === "view" ? 2.6 : mode === "link" ? 1.7 : mode === "text" ? 0 : 1
      gsap.to(ring, {
        scale,
        backgroundColor: mode === "view" ? "rgba(0,251,255,1)" : "rgba(0,251,255,0)",
        borderColor: mode === "view" ? "rgba(0,251,255,0)" : "rgba(230,237,237,0.55)",
        duration: 0.5,
        ease: "expo.out",
      })
      gsap.to(dot, { scale: mode === "default" ? 1 : 0, duration: 0.3, ease: "expo.out" })
      gsap.to(label, { opacity: mode === "view" ? 1 : 0, duration: 0.25 })
    }

    function handleMove(event: PointerEvent) {
      if (!isVisible) {
        isVisible = true
        gsap.set([dot, ring], { x: event.clientX, y: event.clientY })
        gsap.to([dot, ring], { opacity: 1, duration: 0.3 })
      }
      dotX(event.clientX)
      dotY(event.clientY)
      ringX(event.clientX)
      ringY(event.clientY)
    }

    function handleOver(event: PointerEvent) {
      const target = event.target as HTMLElement | null
      if (!target) return

      const viewTarget = target.closest<HTMLElement>("[data-cursor='view']")
      if (viewTarget) {
        setMode("view", viewTarget.dataset.cursorLabel ?? "")
        return
      }
      if (target.closest("input, textarea")) {
        setMode("text")
        return
      }
      setMode(target.closest(INTERACTIVE_SELECTOR) ? "link" : "default")
    }

    function handleLeave() {
      isVisible = false
      gsap.to([dot, ring], { opacity: 0, duration: 0.3 })
    }

    function handleDown() {
      gsap.to(ring, { scale: "-=0.25", duration: 0.2, ease: "power2.out" })
    }

    function handleUp() {
      const mode = currentMode
      currentMode = ""
      setMode(mode, label!.textContent ?? "")
    }

    window.addEventListener("pointermove", handleMove, { passive: true })
    window.addEventListener("pointerover", handleOver, { passive: true })
    window.addEventListener("pointerdown", handleDown, { passive: true })
    window.addEventListener("pointerup", handleUp, { passive: true })
    document.documentElement.addEventListener("pointerleave", handleLeave)

    return () => {
      document.documentElement.classList.remove("has-cursor")
      window.removeEventListener("pointermove", handleMove)
      window.removeEventListener("pointerover", handleOver)
      window.removeEventListener("pointerdown", handleDown)
      window.removeEventListener("pointerup", handleUp)
      document.documentElement.removeEventListener("pointerleave", handleLeave)
    }
  }, [])

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[110] hidden [@media(hover:hover)_and_(pointer:fine)]:block">
      <div
        className="absolute left-0 top-0 -ml-[3px] -mt-[3px] size-1.5 rounded-full bg-bone opacity-0 mix-blend-difference"
        ref={dotRef}
      />
      <div
        className="absolute left-0 top-0 -ml-5 -mt-5 grid size-10 place-items-center rounded-full border border-bone/55 opacity-0"
        ref={ringRef}
      >
        <span
          className="cursor-ring__label font-mono text-[0.3rem] font-medium uppercase tracking-[0.12em] text-ink opacity-0"
          ref={labelRef}
        />
      </div>
    </div>
  )
}
