"use client"

import { useEffect } from "react"

import { gsap } from "@/lib/gsap"
import { prefersReducedMotion } from "@/lib/scroll"
import { chromaShadow, scrollSignal } from "@/lib/signal"

// Ayrışma, elemanın punto büyüklüğüne oranlanır: dev başlıklar ile orta boy metinler aynı oranda açılır.
const CHROMA_RATIO = 0.032
// Bu hızda (px/sn) ve üzerinde ayrışma tam açılır.
const FULL_VELOCITY = 3200

/**
 * Kaydırma hızını ölçer ve görünürdeki [data-chroma] başlıklarına yumuşak bir kanal ayrışması
 * uygular. Yavaş okurken hiçbir şey olmaz; hızlı kaydırınca tipografi sinyal gibi açılıp kapanır.
 */
export function SignalChroma() {
  useEffect(() => {
    if (prefersReducedMotion()) return

    // Yalnızca ekrandaki elemanlar güncellenir; punto değeri bir kez okunup saklanır.
    const visible = new Map<HTMLElement, number>()
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const element = entry.target as HTMLElement
        if (entry.isIntersecting) {
          visible.set(element, parseFloat(getComputedStyle(element).fontSize) * CHROMA_RATIO)
        } else {
          visible.delete(element)
          element.style.textShadow = ""
        }
      })
    })
    document.querySelectorAll<HTMLElement>("[data-chroma]").forEach((element) => observer.observe(element))

    function handleResize() {
      visible.forEach((_, element) => {
        visible.set(element, parseFloat(getComputedStyle(element).fontSize) * CHROMA_RATIO)
      })
    }

    let lastY = window.scrollY
    let smoothed = 0
    let wasActive = false

    function tick(_time: number, deltaTime: number) {
      const y = window.scrollY
      const seconds = Math.max(1, deltaTime) / 1000
      const target = gsap.utils.clamp(-1, 1, (y - lastY) / seconds / FULL_VELOCITY)
      lastY = y

      smoothed += (target - smoothed) * 0.12
      if (Math.abs(smoothed) < 0.004) smoothed = 0
      scrollSignal.velocity = smoothed

      const isActive = smoothed !== 0
      if (!isActive && !wasActive) return
      wasActive = isActive
      visible.forEach((maxOffset, element) => {
        element.style.textShadow = chromaShadow(smoothed * maxOffset)
      })
    }

    gsap.ticker.add(tick)
    window.addEventListener("resize", handleResize)

    return () => {
      gsap.ticker.remove(tick)
      window.removeEventListener("resize", handleResize)
      observer.disconnect()
      visible.forEach((_, element) => {
        element.style.textShadow = ""
      })
      scrollSignal.velocity = 0
    }
  }, [])

  return null
}
