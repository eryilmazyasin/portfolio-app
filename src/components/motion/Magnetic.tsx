"use client"

import { useEffect, useRef, type ReactNode } from "react"

import { gsap } from "@/lib/gsap"
import { hasFinePointer, prefersReducedMotion } from "@/lib/scroll"

interface MagneticProps {
  children: ReactNode
  className?: string
  strength?: number
}

/** İmleç yaklaştıkça içeriği kendine doğru çeken, bırakınca elastik şekilde yerine dönen sarmalayıcı. */
export function Magnetic({ children, className, strength = 0.35 }: MagneticProps) {
  const ref = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const element = ref.current
    if (!element || !hasFinePointer() || prefersReducedMotion()) return

    const xTo = gsap.quickTo(element, "x", { duration: 0.8, ease: "elastic.out(1, 0.4)" })
    const yTo = gsap.quickTo(element, "y", { duration: 0.8, ease: "elastic.out(1, 0.4)" })

    function handleMove(event: PointerEvent) {
      const bounds = element!.getBoundingClientRect()
      xTo((event.clientX - (bounds.left + bounds.width / 2)) * strength)
      yTo((event.clientY - (bounds.top + bounds.height / 2)) * strength)
    }

    function handleLeave() {
      xTo(0)
      yTo(0)
    }

    element.addEventListener("pointermove", handleMove)
    element.addEventListener("pointerleave", handleLeave)

    return () => {
      element.removeEventListener("pointermove", handleMove)
      element.removeEventListener("pointerleave", handleLeave)
    }
  }, [strength])

  return (
    <span className={`inline-block will-change-transform ${className ?? ""}`} ref={ref}>
      {children}
    </span>
  )
}
