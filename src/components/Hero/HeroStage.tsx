"use client"

import { useEffect, useRef, type ReactNode } from "react"

import { gsap } from "@/lib/gsap"
import { heroState } from "@/lib/hero"
import { onIntroComplete } from "@/lib/intro"
import { prefersReducedMotion } from "@/lib/scroll"

interface HeroStageProps {
  children: ReactNode
}

/** "ı" ile "l" harfleri arasındaki boşluğun, isim kutusuna göre piksel konumu. */
function getDiveOrigin(name: HTMLElement) {
  const pivot = name.querySelector<HTMLElement>("[data-hero-pivot]")
  const next = pivot?.nextElementSibling as HTMLElement | null
  if (!pivot) return "50% 50%"

  // offset* değerleri transform'lardan etkilenmez; sahne ölçekliyken yenilense bile doğru kalır.
  const pivotRight = pivot.offsetLeft + pivot.offsetWidth
  const gapCenter = next ? (pivotRight + next.offsetLeft) / 2 : pivotRight
  // Harfler h1'e (position: relative) göre ölçülür; h1, isim kutusunun sol üst köşesinde durur.
  const y = pivot.offsetTop + pivot.offsetHeight * 0.58
  return `${gapCenter}px ${y}px`
}

/**
 * Hero'nun koreografisini yönetir.
 * - Intro: preloader sonrası meta öğeleri sahneye girer.
 * - Masaüstü scroll: sahne sabitlenir, kamera isimdeki "ı" ile "l" arasındaki boşluktan içeri dalar,
 *   kumaş yakınlaşıp mürekkebe söner ve sonraki bölüm karanlıktan doğar.
 * - Mobil scroll: içerik yumuşak bir parallax ile söner (pin yok, dokunmatik scroll'a saygı).
 */
export function HeroStage({ children }: HeroStageProps) {
  const rootRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || prefersReducedMotion()) return

    const ctx = gsap.context(() => {
      gsap.set("[data-hero-fade]", { y: 24, opacity: 0 })
      gsap.set("[data-hero-rule]", { scaleX: 0, transformOrigin: "left center" })
    }, root)

    const mm = gsap.matchMedia(root)
    const updateProgress = (progress: number) => {
      heroState.progress = progress
    }

    mm.add("(min-width: 768px)", () => {
      const name = root.querySelector<HTMLElement>("[data-hero-name]")
      if (!name) return

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "+=110%",
          pin: true,
          scrub: 1,
          // Pinlenen sahne, sayfanın geri kalanındaki trigger'lardan önce hesaplanmalıdır.
          refreshPriority: 2,
          invalidateOnRefresh: true,
          onUpdate: (self) => updateProgress(self.progress),
        },
      })

      tl.to("[data-hero-meta]", { y: -48, opacity: 0, stagger: 0.03, duration: 0.22, ease: "power2.in" }, 0)
        .fromTo(
          name,
          { scale: 1 },
          {
            scale: 11,
            duration: 1,
            ease: "power3.in",
            // Metin her karede yeniden rasterize edilsin diye GPU katmanına alınmaz; büyürken bulanıklaşmaz.
            force3D: false,
            transformOrigin: () => getDiveOrigin(name),
          },
          0
        )
        .to(name, { opacity: 0, duration: 0.22 }, 0.78)
    })

    mm.add("(max-width: 767px)", () => {
      gsap.timeline({
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end: "bottom top",
          scrub: true,
          onUpdate: (self) => updateProgress(self.progress),
        },
      }).to("[data-hero-content]", { yPercent: 18, opacity: 0.15, ease: "none" })
    })

    const unsubscribe = onIntroComplete(() => {
      ctx.add(() => {
        gsap.to("[data-hero-rule]", { scaleX: 1, duration: 1.8, ease: "expo.inOut", delay: 0.2 })
        gsap.to("[data-hero-fade]", {
          y: 0,
          opacity: 1,
          duration: 1.4,
          ease: "expo.out",
          stagger: 0.08,
          delay: 0.55,
        })
      })
    })

    return () => {
      unsubscribe()
      mm.revert()
      ctx.revert()
      heroState.progress = 0
    }
  }, [])

  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate flex min-h-svh flex-col overflow-hidden"
      id="top"
      ref={rootRef}
    >
      {children}
    </section>
  )
}
