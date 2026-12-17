"use client"

import { useEffect, useRef } from "react"

import { gsap } from "@/lib/gsap"
import { heroState } from "@/lib/hero"
import { onIntroComplete } from "@/lib/intro"
import { hasFinePointer, prefersReducedMotion } from "@/lib/scroll"
import { chromaShadow, scrollSignal } from "@/lib/signal"

const BASE_WEIGHT = 380
const MAX_WEIGHT = 860
const RADIUS = 260

// Tüm ayrışma ve kayma miktarları punto büyüklüğüne oranlıdır; isim her ekranda aynı karakterde kalır.
const POINTER_CHROMA = 0.04
// İmleç bu hızda (px/sn) ve üzerinde hareket ederken ayrışma tam açılır.
const FULL_SPEED = 1800
const POINTER_DRIFT = 0.012
const SWEEP_CHROMA = 0.04
const SWEEP_DRIFT = 0.008
const SCROLL_CHROMA = 0.03
const SWEEP_DURATION = 1500
// Hero içeriğindeki okunabilirlik gölgesi; harfe satır içi gölge yazılınca kaybolmasın diye korunur.
const BASE_SHADOW = "0 1px 18px rgb(10 10 11 / 0.55)"

interface HeroNameProps {
  firstName: string
  lastName: string
  /** Scroll dalışının içinden geçeceği harf: bu harf ile sonraki harf arasındaki boşluk. */
  pivot: { line: number; char: number }
}

interface CharState {
  weight: number
  chromaX: number
  chromaY: number
  drift: number
}

/**
 * Dev isim tipografisi ve sitenin "sinyal" dilinin merkezi.
 * - İmleç yaklaştıkça harf değişken fontta kalınlaşır; hızlı geçişte hareket yönünde kanal ayrışması
 *   açılır ve harfler hafifçe geride kalıp yerine yaylanır.
 * - Ara sıra (ve isme dokununca) ismin içinden yukarıdan aşağı yumuşak bir sinyal dalgası geçer.
 * - Hızlı kaydırma, sayfadaki başlıklarla aynı kanal ayrışmasını isme de uygular.
 *
 * WebGL isim katmanı (HeroCanvas) hazır olduğunda h1'e `data-glass` yazılır: isim artık shader'da
 * ışık ve gölgeyle çizilir, DOM harfleri yalnızca erişilebilirlik ve yerleşim için kalır ve bu
 * dosyadaki efektler yedek (WebGL'siz veya hareketi azaltılmış) mod olarak uykuya geçer.
 */
export function HeroName({ firstName, lastName, pivot }: HeroNameProps) {
  const rootRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const chars = Array.from(root.querySelectorAll<HTMLElement>("[data-char]"))
    const lines = Array.from(root.querySelectorAll<HTMLElement>("[data-hero-line]"))
    const reduceMotion = prefersReducedMotion()
    // Satır maskesi yalnızca harflerin aşağıdan yükselişi içindir; sonra "y"nin kuyruğu kesilmesin diye kalkar.
    const releaseMask = () => lines.forEach((line) => (line.style.overflow = "visible"))
    if (reduceMotion) releaseMask()

    if (!reduceMotion) gsap.set(chars, { yPercent: 118, rotate: 6, willChange: "transform" })

    const unsubscribeIntro = onIntroComplete(() => {
      if (reduceMotion) return
      gsap.to(chars, {
        yPercent: 0,
        rotate: 0,
        duration: 1.6,
        ease: "expo.out",
        stagger: 0.05,
        delay: 0.15,
        // Intro bitince GPU katmanı bırakılır; scroll dalışında harfler keskin kalır.
        onComplete: () => {
          gsap.set(chars, { willChange: "auto" })
          releaseMask()
        },
      })
    })

    if (reduceMotion) return unsubscribeIntro

    const stopSignal = setupSignal(root, chars)
    return () => {
      unsubscribeIntro()
      stopSignal()
    }
  }, [])

  return (
    <h1
      aria-label={`${firstName} ${lastName}`}
      className="relative flex select-none flex-wrap gap-x-[0.22em] font-sans text-bone lg:flex-nowrap"
      id="hero-title"
      ref={rootRef}
    >
      {/* İsim soldan sağa tek satır okunur; dar ekranda soyad alt satıra, yine sola hizalı kırılır. */}
      {[firstName, lastName].map((word, lineIndex) => (
        <span
          aria-hidden="true"
          className="flex overflow-hidden pb-[0.04em] leading-[0.86] tracking-[-0.065em]"
          data-hero-line={lineIndex}
          key={word}
        >
          {Array.from(word).map((char, charIndex) => (
            <span
              className="inline-block origin-bottom-left"
              data-char
              data-hero-pivot={lineIndex === pivot.line && charIndex === pivot.char ? "" : undefined}
              key={`${char}-${charIndex}`}
              style={{ fontVariationSettings: `"wght" ${BASE_WEIGHT}` }}
            >
              {char}
            </span>
          ))}
        </span>
      ))}
    </h1>
  )
}

function setupSignal(root: HTMLElement, chars: HTMLElement[]) {
  const canHover = hasFinePointer()
  const states: CharState[] = chars.map(() => ({ weight: BASE_WEIGHT, chromaX: 0, chromaY: 0, drift: 0 }))
  const pointer = { x: -9999, y: -9999, dirX: 1, dirY: 0, travel: 0 }
  const sweep = { active: false, start: 0 }
  const sweepEase = gsap.parseEase("power2.inOut")

  let fontSize = parseFloat(getComputedStyle(root).fontSize)
  let speed = 0
  let lastTick = 0
  let isPointerActive = false
  let frameId = 0
  let idleTimer = 0
  let introTimer = 0
  let ambientTimer = 0
  let isReset = false

  const isGlass = () => root.hasAttribute("data-glass")

  function wake() {
    if (!frameId) frameId = requestAnimationFrame(tick)
  }

  /** WebGL katmanı devraldığında harfler yalın hâline döner; dalışta görünen DOM metni temiz olur. */
  function resetChars() {
    if (isReset) return
    isReset = true
    states.forEach((state) => {
      state.weight = BASE_WEIGHT
      state.chromaX = 0
      state.chromaY = 0
      state.drift = 0
    })
    chars.forEach((char) => {
      char.style.fontVariationSettings = `"wght" ${BASE_WEIGHT}`
      char.style.textShadow = ""
      char.style.translate = ""
    })
  }

  function tick(now: number) {
    frameId = 0
    if (isGlass()) {
      resetChars()
      lastTick = 0
      return
    }
    isReset = false
    const progress = heroState.progress
    const isDiving = progress > 0.001

    // Hız, kare sayısından bağımsız olsun diye px/sn cinsinden ölçülür (60 Hz ve 120 Hz ekranda aynı his).
    const seconds = lastTick ? Math.min(0.05, Math.max(0.004, (now - lastTick) / 1000)) : 1 / 60
    lastTick = now
    speed = speed * 0.82 + Math.min(1, pointer.travel / seconds / FULL_SPEED) * 0.18
    pointer.travel = 0

    // Sinyal dalgası: ismin tepesinden tabanına yumuşak bir eğriyle iner, başta ve sonda kendiliğinden söner.
    let sweepY = 0
    let sweepStrength = 0
    if (sweep.active) {
      const t = (now - sweep.start) / SWEEP_DURATION
      if (t >= 1) {
        sweep.active = false
      } else {
        sweepY = -0.25 + sweepEase(t) * 1.5
        sweepStrength = Math.sin(Math.PI * t)
      }
    }

    // Dalış sırasında isim büyüdükçe gölge de büyür; ekrandaki ayrışmayı sabit tutmak için bölünür.
    const scrollChroma = (scrollSignal.velocity * fontSize * SCROLL_CHROMA) / (1 + progress * 10)

    // Önce tüm ölçümler okunur, sonra tüm stiller yazılır: tek layout geçişi, layout thrash yok.
    const rootRect = root.getBoundingClientRect()
    const rects = chars.map((char) => char.getBoundingClientRect())
    let isSettled = !sweep.active && !isPointerActive && scrollChroma === 0

    rects.forEach((rect, index) => {
      const state = states[index]
      const centerX = rect.left + rect.width / 2
      const centerY = rect.top + rect.height / 2
      const proximity =
        canHover && !isDiving ? Math.max(0, 1 - Math.hypot(pointer.x - centerX, pointer.y - centerY) / RADIUS) : 0
      const energy = proximity * speed

      let targetChromaX = pointer.dirX * energy * fontSize * POINTER_CHROMA + scrollChroma
      const targetChromaY = pointer.dirY * energy * fontSize * POINTER_CHROMA
      let targetDrift = -pointer.dirX * energy * fontSize * POINTER_DRIFT

      if (sweepStrength > 0) {
        const local = (centerY - rootRect.top) / rootRect.height
        const distance = (local - sweepY) / 0.2
        const band = Math.exp(-distance * distance) * sweepStrength
        targetChromaX += band * fontSize * SWEEP_CHROMA
        targetDrift += band * fontSize * SWEEP_DRIFT
      }

      const targetWeight = BASE_WEIGHT + (MAX_WEIGHT - BASE_WEIGHT) * proximity ** 1.6
      state.weight += (targetWeight - state.weight) * 0.14
      state.chromaX += (targetChromaX - state.chromaX) * 0.2
      state.chromaY += (targetChromaY - state.chromaY) * 0.2
      state.drift += (targetDrift - state.drift) * 0.16

      if (
        Math.abs(targetWeight - state.weight) > 0.5 ||
        Math.abs(targetChromaX - state.chromaX) > 0.05 ||
        Math.abs(targetChromaY - state.chromaY) > 0.05 ||
        Math.abs(targetDrift - state.drift) > 0.05
      ) {
        isSettled = false
      }
    })

    chars.forEach((char, index) => {
      const state = states[index]
      if (canHover) char.style.fontVariationSettings = `"wght" ${state.weight.toFixed(1)}`
      char.style.textShadow = chromaShadow(state.chromaX, state.chromaY, BASE_SHADOW)
      char.style.translate = Math.abs(state.drift) < 0.05 ? "" : `${state.drift.toFixed(2)}px 0`
    })

    if (isSettled) {
      lastTick = 0
    } else {
      wake()
    }
  }

  function startSweep() {
    if (isGlass() || sweep.active || heroState.progress > 0.001 || document.hidden) return
    sweep.active = true
    sweep.start = performance.now()
    wake()
  }

  // Ara sıra kendiliğinden geçen dalga, efektin varlığını fark ettirir; hover beklemeden ismi canlı tutar.
  function scheduleAmbient(delay: number) {
    ambientTimer = window.setTimeout(() => {
      if (!isPointerActive && window.scrollY < window.innerHeight * 0.5) startSweep()
      scheduleAmbient(7000 + Math.random() * 4000)
    }, delay)
  }

  function handleMove(event: PointerEvent) {
    if (pointer.x > -9999) {
      const dx = event.clientX - pointer.x
      const dy = event.clientY - pointer.y
      const distance = Math.hypot(dx, dy)
      if (distance > 0.5) {
        pointer.dirX = dx / distance
        pointer.dirY = dy / distance
      }
      pointer.travel += distance
    }
    pointer.x = event.clientX
    pointer.y = event.clientY
    isPointerActive = true

    // İmleç durunca döngü kendiliğinden sönümlenip uykuya geçebilsin.
    window.clearTimeout(idleTimer)
    idleTimer = window.setTimeout(() => {
      isPointerActive = false
    }, 120)

    wake()
  }

  function handleLeave() {
    pointer.x = -9999
    pointer.y = -9999
    isPointerActive = false
    wake()
  }

  function handleResize() {
    fontSize = parseFloat(getComputedStyle(root).fontSize)
  }

  const unsubscribeIntro = onIntroComplete(() => {
    // Harfler yerine oturur oturmaz ilk dalga geçer: ziyaretçi efekti ilk saniyelerde görür.
    introTimer = window.setTimeout(() => {
      startSweep()
      scheduleAmbient(7000 + Math.random() * 3000)
    }, 1900)
  })

  if (canHover) {
    window.addEventListener("pointermove", handleMove, { passive: true })
    document.documentElement.addEventListener("pointerleave", handleLeave)
  }
  root.addEventListener("pointerdown", startSweep)
  window.addEventListener("scroll", wake, { passive: true })
  window.addEventListener("resize", handleResize)

  return () => {
    unsubscribeIntro()
    cancelAnimationFrame(frameId)
    window.clearTimeout(idleTimer)
    window.clearTimeout(introTimer)
    window.clearTimeout(ambientTimer)
    window.removeEventListener("pointermove", handleMove)
    document.documentElement.removeEventListener("pointerleave", handleLeave)
    root.removeEventListener("pointerdown", startSweep)
    window.removeEventListener("scroll", wake)
    window.removeEventListener("resize", handleResize)
  }
}
