"use client"

import { useEffect, useRef } from "react"

import { ScrollTrigger } from "@/lib/gsap"
import { prefersReducedMotion } from "@/lib/scroll"
import { cn } from "@/lib/utils"

interface SectionLabelProps {
  label: string
  className?: string
}

const TYPE_MS = 45

/**
 * Bölüm etiketi: numara ya da büyük harfli mono yerine sade bir başlık ve sonunda bir terminal imleci.
 * Görünür olduğunda etiket harf harf yazılır, imleç birkaç kez yanıp söner ve yerinde sabitlenir;
 * açılış terminali ve hero'daki kod paneliyle aynı dili konuşur.
 */
export function SectionLabel({ label, className }: SectionLabelProps) {
  const rootRef = useRef<HTMLParagraphElement>(null)
  const textRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const text = textRef.current
    if (!root || !text || prefersReducedMotion()) return

    let timer = 0
    text.textContent = ""
    root.removeAttribute("data-typed")

    function type(index = 1) {
      text!.textContent = label.slice(0, index)
      if (index < label.length) {
        timer = window.setTimeout(() => type(index + 1), TYPE_MS)
      } else {
        root!.dataset.typed = "true"
      }
    }

    const trigger = ScrollTrigger.create({
      trigger: root,
      start: "top 90%",
      once: true,
      onEnter: () => type(),
    })

    return () => {
      trigger.kill()
      window.clearTimeout(timer)
      text.textContent = label
      root.dataset.typed = "true"
    }
  }, [label])

  return (
    <p
      className={cn("group/label flex items-baseline text-[0.95rem] font-medium tracking-[-0.015em] text-bone", className)}
      data-typed="true"
      ref={rootRef}
    >
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="whitespace-pre" ref={textRef}>
        {label}
      </span>
      {/* Yazım bitince üç kez yanıp söner ve dinlenme hâlinde sabit kalır. */}
      <span
        aria-hidden="true"
        className="ml-[0.2em] inline-block h-[0.95em] w-[0.46em] translate-y-[0.14em] bg-signal group-data-[typed]/label:animate-[caret-blink_1.05s_steps(1)_3]"
      />
    </p>
  )
}
