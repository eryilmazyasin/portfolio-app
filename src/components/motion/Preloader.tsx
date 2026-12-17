"use client"

import { Check, Minus } from "lucide-react"
import { useLayoutEffect, useRef, useState } from "react"

import { waitForBoot } from "@/lib/boot"
import { gsap } from "@/lib/gsap"
import { completeIntro, isIntroComplete } from "@/lib/intro"
import { prefersReducedMotion } from "@/lib/scroll"

interface PreloaderProps {
  /** Bu yılki GitHub katkı sayısı; alınamadıysa satır gösterilmez. */
  contributions: number | null
  projectCount: number
}

type BootLineKey = "fonts" | "webgl" | "github" | "projects" | "sections"

interface BootLine {
  key: BootLineKey
  label: string
  detail: string
  /** Sunucuda bilinen değer; tarayıcıda ölçülen satırlarda çalışma anında doldurulur. */
  meta: string
}

const COMMAND = "npm run dev"
const SEGMENTS = 48
const STEP_GAP_MS = 170
const LATE_HYDRATION_MS = 4500
// Perde ortadaki tek piksellik bir çizgiye kapanır; bu çizgi de sönerek hero'yu açar.
const SEAM_CLIP = "inset(49.94% 0% 49.94% 0%)"

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Font dosyalarının ağdan gelişi için geçen gerçek süre; tarayıcı önbelleğindeyse "cached". */
async function measureFonts() {
  await document.fonts.ready
  const entries = performance
    .getEntriesByType("resource")
    .filter((entry): entry is PerformanceResourceTiming => /\/fonts\/.+\.woff2/.test(entry.name))
  if (!entries.length) return "cached"
  const start = Math.min(...entries.map((entry) => entry.startTime))
  const end = Math.max(...entries.map((entry) => entry.responseEnd))
  return `${Math.max(1, Math.round(end - start))}ms`
}

/**
 * Açılış, bir geliştirme sunucusunun terminalde ayağa kalkışı gibi kurgulanır.
 * Satırlar süs değildir: font yüklemesi ve shader derlemesi gerçekten beklenir ve ölçülen süreler yazılır,
 * GitHub ve proje sayıları sunucudan gelir. İş bittiğinde ekran ortadaki sinyal çizgisine kapanıp hero'yu açar.
 */
export function Preloader({ contributions, projectCount }: PreloaderProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  // Locale değişimi gibi istemci tarafı yeniden mount'larda intro tekrar oynatılmaz.
  const [isDone, setIsDone] = useState(isIntroComplete)

  const lines: BootLine[] = [
    { key: "fonts", label: "fonts", detail: "geist sans · geist mono", meta: "" },
    { key: "webgl", label: "webgl", detail: "silk.frag compiled", meta: "" },
    ...(contributions === null
      ? []
      : [{ key: "github" as const, label: "github", detail: `${contributions} contributions this year`, meta: "ssr" }]),
    { key: "projects", label: "projects", detail: `${projectCount} shipped to production`, meta: "ssr" },
    { key: "sections", label: "sections", detail: "about · skills · work · experience · contact", meta: "5" },
  ]

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return

    // JS, CSS güvenlik çıkışından (5 sn) sonra yüklendiyse preloader'ı yeniden göstermek yerine siteyi açar.
    const isLateHydration = performance.now() > LATE_HYDRATION_MS
    if (!isLateHydration) root.dataset.ready = "true"

    const find = (selector: string) => root.querySelector<HTMLElement>(selector)
    const content = find("[data-boot-content]")
    const command = find("[data-boot-command]")
    const commandCaret = find("[data-boot-caret]")
    const npm = find("[data-boot-npm]")
    const ready = find("[data-boot-ready]")
    const readyTime = find("[data-boot-ready-time]")
    const percent = find("[data-boot-percent]")
    const elapsed = find("[data-boot-elapsed]")
    const seam = find("[data-boot-seam]")
    const lineEls = Array.from(root.querySelectorAll<HTMLElement>("[data-boot-line]"))
    const cells = Array.from(root.querySelectorAll<HTMLElement>("[data-boot-cell]"))

    const progress = { value: 0 }
    const renderProgress = () => {
      const value = Math.round(progress.value)
      if (percent) percent.textContent = String(value).padStart(3, "0")
      if (elapsed) elapsed.textContent = `${(performance.now() / 1000).toFixed(2)}s`
      const lit = Math.round((value / 100) * cells.length)
      cells.forEach((cell, index) => cell.toggleAttribute("data-on", index < lit))
    }

    const finish = () => {
      completeIntro()
      setIsDone(true)
    }

    if (prefersReducedMotion() || isLateHydration) {
      if (command) command.textContent = COMMAND
      gsap.set([npm, ready, ...lineEls], { opacity: 1 })
      progress.value = 100
      renderProgress()
      gsap.to(root, {
        autoAlpha: 0,
        duration: isLateHydration ? 0.01 : 0.4,
        delay: isLateHydration ? 0 : 0.6,
        onComplete: finish,
      })
      return
    }

    let cancelled = false
    const ctx = gsap.context(() => {}, root)
    const advance = (target: number) =>
      ctx.add(() => gsap.to(progress, { value: target, duration: 0.5, ease: "power2.out", onUpdate: renderProgress }))

    // Tarayıcıda ölçülen satırlar; diğerleri sunucudan gelen değerle yazılır.
    const tasks: Partial<Record<BootLineKey, (line: HTMLElement) => Promise<string>>> = {
      fonts: () => measureFonts(),
      webgl: async (line) => {
        const result = await waitForBoot("shader", 2500)
        if (result?.ok) return `${Math.max(1, Math.round(result.ms))}ms`
        line.dataset.failed = "true"
        const detail = line.querySelector<HTMLElement>("[data-boot-detail]")
        if (detail) detail.textContent = "unavailable · static fallback"
        return result ? "skip" : "timeout"
      },
    }

    async function run() {
      await wait(260)
      if (cancelled) return

      // Komut tuş tuş yazılır, ardından npm'in kendi başlık satırları düşer.
      const typed = { count: 0 }
      await new Promise<void>((resolve) => {
        ctx.add(() =>
          gsap.to(typed, {
            count: COMMAND.length,
            duration: COMMAND.length * 0.05,
            ease: `steps(${COMMAND.length})`,
            onUpdate: () => {
              if (command) command.textContent = COMMAND.slice(0, Math.round(typed.count))
            },
            onComplete: resolve,
          })
        )
      })
      await wait(180)
      if (cancelled) return
      commandCaret?.classList.add("hidden")
      ctx.add(() => gsap.to(npm, { opacity: 1, duration: 0.2 }))
      advance(6)

      for (const [index, line] of lineEls.entries()) {
        const task = tasks[line.dataset.bootLine as BootLineKey]
        const [meta] = await Promise.all([task ? task(line) : Promise.resolve(""), wait(STEP_GAP_MS)])
        if (cancelled) return
        const metaEl = line.querySelector<HTMLElement>("[data-boot-meta]")
        if (meta && metaEl) metaEl.textContent = meta
        ctx.add(() => gsap.fromTo(line, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.4, ease: "expo.out" }))
        advance(6 + ((index + 1) / lineEls.length) * 86)
      }

      await wait(160)
      if (cancelled) return
      if (readyTime) readyTime.textContent = `${(performance.now() / 1000).toFixed(2)}s`
      ctx.add(() => gsap.fromTo(ready, { opacity: 0, x: -10 }, { opacity: 1, x: 0, duration: 0.4, ease: "expo.out" }))
      advance(100)

      await wait(560)
      if (cancelled) return

      ctx.add(() => {
        gsap
          .timeline()
          .to(content, { opacity: 0, y: -14, duration: 0.35, ease: "power2.in" })
          .set(seam, { opacity: 1 })
          .add(() => completeIntro())
          .to(root, { clipPath: SEAM_CLIP, duration: 0.9, ease: "expo.inOut" })
          .to(seam, { scaleX: 0, duration: 0.5, ease: "expo.inOut" }, "-=0.25")
          .add(() => setIsDone(true))
      })
    }

    void run()

    return () => {
      cancelled = true
      ctx.revert()
    }
  }, [])

  if (isDone) return null

  return (
    <div
      aria-hidden="true"
      className="preloader fixed inset-0 z-[100] bg-ink text-bone [clip-path:inset(0%_0%_0%_0%)]"
      ref={rootRef}
    >
      <div
        className="absolute inset-0 flex flex-col px-5 py-5 font-mono text-[clamp(0.8rem,1.4vw,1.3rem)] leading-[2] [font-variant-ligatures:none] sm:px-8 sm:py-7"
        data-boot-content
      >
        <div className="flex justify-between text-[0.68rem] uppercase leading-none tracking-[0.16em] text-ash">
          <span>~/yasin-eryilmaz</span>
          <span>zsh · portfolio</span>
        </div>

        <div className="my-auto w-full max-w-[64rem]">
          <p className="whitespace-nowrap">
            <span className="text-signal">$</span> <span data-boot-command />
            <span className="caret ml-0.5 inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-signal" data-boot-caret />
          </p>
          <div className="text-ash opacity-0" data-boot-npm>
            <p>&gt; yasin-eryilmaz@2026.12.0 dev</p>
            <p>&gt; next dev --turbopack</p>
          </div>

          <ul className="mt-[1em]">
            {lines.map((line) => (
              <li
                className="group/line grid grid-cols-[1.6em_9ch_minmax(0,1fr)] gap-x-[1ch] opacity-0 sm:grid-cols-[1.6em_9ch_minmax(0,1fr)_7ch]"
                data-boot-line={line.key}
                key={line.key}
              >
                <span className="flex items-center text-signal group-data-[failed]/line:text-ash">
                  <Check aria-hidden="true" className="size-[0.95em] group-data-[failed]/line:hidden" strokeWidth={2.5} />
                  <Minus aria-hidden="true" className="hidden size-[0.95em] group-data-[failed]/line:block" strokeWidth={2.5} />
                </span>
                <span className="text-bone">{line.label}</span>
                <span className="truncate text-ash" data-boot-detail>{line.detail}</span>
                <span className="hidden text-right tabular-nums text-ash/60 sm:block" data-boot-meta>{line.meta}</span>
              </li>
            ))}
          </ul>

          <p className="mt-[1em] opacity-0" data-boot-ready>
            <span className="text-signal">ready</span> <span className="text-ash">in</span>{" "}
            <span className="tabular-nums" data-boot-ready-time>0.00s</span>
            <span className="text-ash"> — yasineryilmaz.com</span>
            <span className="caret ml-1.5 inline-block h-[1.1em] w-[0.55em] translate-y-[0.2em] bg-signal" />
          </p>
        </div>

        {/* Büyük yüzde, log'un küçük ölçeğine karşı kompozisyonun ağırlık noktasıdır. */}
        <p className="mb-4 self-end text-[clamp(3.5rem,11vw,10.5rem)] font-light leading-[0.8] tracking-[-0.07em] tabular-nums text-bone">
          <span data-boot-percent>000</span>
          <span className="text-signal">%</span>
        </p>

        <div className="flex items-center gap-4 text-[0.68rem] uppercase leading-none tracking-[0.16em] text-ash">
          <span>build</span>
          <div className="flex h-2 flex-1 gap-[3px]">
            {Array.from({ length: SEGMENTS }, (_, index) => (
              <span className="flex-1 bg-bone/[0.08] data-[on]:bg-signal" data-boot-cell key={index} />
            ))}
          </div>
          <span className="tabular-nums" data-boot-elapsed>0.00s</span>
        </div>
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-signal opacity-0 shadow-[0_0_14px_rgb(0_251_255/0.9)]"
        data-boot-seam
      />
    </div>
  )
}
