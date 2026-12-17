"use client"

import { useEffect, useRef, type ReactNode } from "react"

import { gsap } from "@/lib/gsap"
import { hasFinePointer, prefersReducedMotion } from "@/lib/scroll"

interface ProjectsRailProps {
  header: ReactNode
  children: ReactNode
  total: number
}

/**
 * Masaüstünde bölümü sabitleyip dikey scroll'u yatay bir proje galerisine çevirir.
 * Kart görselleri galeri hareketine bağlı parallax alır; imleçle 3B olarak eğilir.
 * Mobilde ve hareket azaltma tercihinde kartlar doğal dikey akışta kalır.
 */
export function ProjectsRail({ header, children, total }: ProjectsRailProps) {
  const pinRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLDivElement>(null)
  const counterRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const pin = pinRef.current
    const track = trackRef.current
    if (!pin || !track || prefersReducedMotion()) return

    const mm = gsap.matchMedia()

    mm.add("(min-width: 768px)", () => {
      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth)

      const tween = gsap.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: pin,
          pin: true,
          scrub: 1,
          // Hero pin'inden sonra, sayfadaki diğer trigger'lardan önce hesaplanır.
          refreshPriority: 1,
          start: "top top",
          end: () => `+=${distance()}`,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (progressRef.current) progressRef.current.style.transform = `scaleX(${self.progress})`
            if (counterRef.current) {
              const active = Math.min(total, Math.floor(self.progress * total) + 1)
              counterRef.current.textContent = String(active).padStart(2, "0")
            }
          },
        },
      })

      // data-parallax değeri kayma miktarıdır (yüzde); farklı değerler aynı kartta derinlik katmanları oluşturur.
      track.querySelectorAll<HTMLElement>("[data-parallax]").forEach((element) => {
        const amount = Number(element.dataset.parallax) || 14
        gsap.fromTo(
          element,
          { xPercent: -amount },
          {
            xPercent: amount,
            ease: "none",
            scrollTrigger: {
              trigger: element.closest("[data-project-card]") ?? element,
              containerAnimation: tween,
              start: "left right",
              end: "right left",
              scrub: true,
            },
          }
        )
      })
    })

    // Kartların imleçle eğilmesi ve ışık yansımasının imleci takip etmesi.
    const cleanups: Array<() => void> = []
    if (hasFinePointer()) {
      track.querySelectorAll<HTMLElement>("[data-tilt]").forEach((card) => {
        const glare = card.querySelector<HTMLElement>("[data-glare]")
        const rotateX = gsap.quickTo(card, "rotateX", { duration: 0.8, ease: "power3" })
        const rotateY = gsap.quickTo(card, "rotateY", { duration: 0.8, ease: "power3" })

        function handleMove(event: PointerEvent) {
          const bounds = card.getBoundingClientRect()
          const x = (event.clientX - bounds.left) / bounds.width
          const y = (event.clientY - bounds.top) / bounds.height
          rotateY((x - 0.5) * 7)
          rotateX((0.5 - y) * 7)
          if (glare) {
            glare.style.opacity = "1"
            glare.style.background = `radial-gradient(500px circle at ${x * 100}% ${y * 100}%, rgba(255,255,255,0.12), transparent 45%)`
          }
        }

        function handleLeave() {
          rotateX(0)
          rotateY(0)
          if (glare) glare.style.opacity = "0"
        }

        card.addEventListener("pointermove", handleMove)
        card.addEventListener("pointerleave", handleLeave)
        cleanups.push(() => {
          card.removeEventListener("pointermove", handleMove)
          card.removeEventListener("pointerleave", handleLeave)
        })
      })
    }

    return () => {
      cleanups.forEach((cleanup) => cleanup())
      mm.revert()
    }
  }, [total])

  return (
    <div className="relative flex flex-col md:h-svh md:overflow-hidden motion-reduce:md:h-auto motion-reduce:md:overflow-visible" ref={pinRef}>
      <div className="px-5 pt-28 sm:px-8 md:pt-24">{header}</div>

      <div className="mt-10 flex items-center gap-5 px-5 font-mono text-[0.7rem] uppercase tracking-[0.16em] text-ash sm:px-8 md:mt-auto">
        <span>
          <span className="text-bone" ref={counterRef}>01</span> / {String(total).padStart(2, "0")}
        </span>
        <div className="relative hidden h-px flex-1 bg-line md:block">
          <div className="absolute inset-0 origin-left scale-x-0 bg-signal" ref={progressRef} />
        </div>
      </div>

      <div
        className="mt-8 flex flex-col gap-6 px-5 pb-10 [perspective:1400px] sm:px-8 md:mb-auto md:mt-6 md:w-max md:flex-row md:gap-8 md:pb-0 motion-reduce:md:w-auto motion-reduce:md:flex-col motion-reduce:md:pb-10"
        ref={trackRef}
      >
        {children}
      </div>
    </div>
  )
}
