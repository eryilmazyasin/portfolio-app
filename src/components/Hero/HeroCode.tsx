"use client"

import { Fragment, useEffect, useRef, type ReactNode } from "react"

import { gsap } from "@/lib/gsap"
import { heroState } from "@/lib/hero"
import { onIntroComplete } from "@/lib/intro"
import { prefersReducedMotion } from "@/lib/scroll"

interface HeroCodeProps {
  roles: string[]
  stack: string[]
  latest: { label: string; href: string } | null
  projectCount: number
}

const TYPE_DELAY = 0.95
const ROLE_HOLD_MS = 3200
const DELETE_MS = 22
const TYPE_MS = 42
const SPINNER = ["-", "\\", "|", "/"]

// Tek renkli sözdizimi vurgusu: yalnızca string değerler sinyal rengini alır, gerisi gri tonlarıdır.
const kw = (text: string) => <span className="text-ash">{text}</span>
const id = (text: string) => <span className="text-bone">{text}</span>
const prop = (text: string) => <span className="text-bone/70">{text}</span>
const punct = (text: string) => <span className="text-ash">{text}</span>
const str = (text: string) => <span className="text-signal">{text}</span>

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Hero'daki kod paneli: geliştiriciyi bir TypeScript nesnesi olarak tanımlar.
 * Intro bittiğinde satırlar yazılır, `ship()` çağrısı kısa bir spinner'dan sonra canlı proje sayısını döndürür,
 * ardından rol değeri editördeki gibi silinip bir sonrakiyle yeniden yazılır.
 */
export function HeroCode({ roles, stack, latest, projectCount }: HeroCodeProps) {
  const rootRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root || prefersReducedMotion()) return

    const texts = Array.from(root.querySelectorAll<HTMLElement>("[data-code-text]"))
    const role = root.querySelector<HTMLElement>("[data-code-role]")
    const caret = root.querySelector<HTMLElement>("[data-code-caret]")
    const status = root.querySelector<HTMLElement>("[data-code-status]")
    const result = status?.textContent ?? ""
    let cancelled = false

    const ctx = gsap.context(() => {
      gsap.set(texts, { clipPath: "inset(0% 100% 0% 0%)" })
      gsap.set(caret, { opacity: 0 })
    }, root)
    // Sonuç satırı, ship() çağrısı gerçekten "çalışana" kadar bekleme durumunda yazılır.
    if (status) status.textContent = `${SPINNER[0]} shipping…`

    async function cycleRoles() {
      let index = 0
      while (!cancelled && roles.length > 1) {
        await wait(ROLE_HOLD_MS)
        // Sekme arka plandayken ya da sahne dalıştayken metin değiştirilmez.
        if (cancelled) return
        if (document.hidden || heroState.progress > 0.02 || !role) continue

        const current = roles[index]
        for (let length = current.length; length >= 0; length -= 1) {
          if (cancelled) return
          role.textContent = current.slice(0, length)
          await wait(DELETE_MS)
        }
        index = (index + 1) % roles.length
        const next = roles[index]
        await wait(220)
        for (let length = 1; length <= next.length; length += 1) {
          if (cancelled) return
          role.textContent = next.slice(0, length)
          await wait(TYPE_MS)
        }
      }
    }

    async function ship() {
      if (!status) return
      const started = performance.now()
      let frame = 0
      // Spinner gerçek bir bekleme süresi kadar döner; sonuç satırı ardından yazılır.
      while (!cancelled && performance.now() - started < 760) {
        status.textContent = `${SPINNER[frame % SPINNER.length]} shipping…`
        frame += 1
        await wait(90)
      }
      if (cancelled) return
      status.textContent = result
      status.dataset.done = "true"
    }

    const unsubscribe = onIntroComplete(() => {
      ctx.add(() => {
        const tl = gsap.timeline({ delay: TYPE_DELAY })
        texts.forEach((text) => {
          const length = Math.max(1, text.textContent?.length ?? 1)
          tl.to(text, {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: Math.min(0.5, length * 0.012),
            ease: `steps(${Math.min(length, 40)})`,
          })
        })
        tl.set(caret, { opacity: 1 }).add(() => {
          void ship().then(() => {
            if (!cancelled) void cycleRoles()
          })
        })
      })
    })

    return () => {
      cancelled = true
      unsubscribe()
      ctx.revert()
      if (role) role.textContent = roles[0]
      if (status) status.textContent = result
    }
  }, [roles])

  const lines: ReactNode[] = [
    <>
      {kw("const")} {id("yasin")} {punct("=")} {kw("new")} {id("Developer")}
      {punct("({")}
    </>,
    <>
      {"  "}
      {prop("role")}
      {punct(":")} <span className="text-signal">&quot;<span data-code-role>{roles[0]}</span>
        <span className="caret -mb-[0.15em] ml-px inline-block h-[1.05em] w-[0.5em] bg-signal" data-code-caret />&quot;</span>
      {punct(",")}
    </>,
    <>
      {"  "}
      {prop("stack")}
      {punct(": [")}
      {stack.map((item, index) => (
        <Fragment key={item}>
          {str(`"${item}"`)}
          {index < stack.length - 1 && punct(", ")}
        </Fragment>
      ))}
      {punct("],")}
    </>,
    latest ? (
      <>
        {"  "}
        {prop("latest")}
        {punct(":")}{" "}
        <a
          className="text-signal underline decoration-signal/30 underline-offset-4 transition-colors hover:decoration-signal"
          href={latest.href}
          rel="noreferrer"
          tabIndex={-1}
          target="_blank"
        >
          &quot;{latest.label}&quot;
        </a>
        {punct(",")}
      </>
    ) : null,
    <>{punct("})")}</>,
    <>&nbsp;</>,
    <>
      {kw("await")} {id("yasin")}
      {punct(".")}
      {id("ship")}
      {punct("()")}
    </>,
    <>
      <span className="text-ash/60">{"// "}</span>
      <span className="text-ash/60 data-[done]:text-bone/80" data-code-status>
        ✓ {projectCount} projects live in production
      </span>
    </>,
  ].filter(Boolean)

  return (
    <figure
      aria-hidden="true"
      className="overflow-hidden rounded-xl border border-line bg-ink/55 font-mono text-[0.7rem] leading-[1.9] lg:text-[clamp(0.65rem,min(0.98vw,1.55svh),0.95rem)] [@media(max-height:760px)]:leading-[1.6] [font-variant-ligatures:none] shadow-[0_40px_90px_-30px_rgb(0_0_0/0.8)] backdrop-blur-xl [text-shadow:none]"
      ref={rootRef}
    >
      <figcaption className="flex h-9 items-center gap-1.5 border-b border-line px-4 text-[0.68rem] text-ash">
        <span className="size-2 rounded-full bg-bone/15" />
        <span className="size-2 rounded-full bg-bone/15" />
        <span className="size-2 rounded-full bg-bone/15" />
        <span className="ml-3 flex items-center gap-2 text-bone/80">
          yasin.ts
          <span className="size-1.5 rounded-full bg-signal" />
        </span>
        <span className="ml-auto uppercase tracking-[0.14em]">TypeScript</span>
      </figcaption>
      <pre className="px-4 py-3.5 sm:pl-2">
        <code className="block">
          {lines.map((line, index) => (
            <span className="flex whitespace-pre" key={index}>
              <span className="hidden w-8 shrink-0 select-none pr-4 text-right tabular-nums text-ash/35 sm:inline-block">{index + 1}</span>
              <span className="min-w-0" data-code-text>{line}</span>
            </span>
          ))}
        </code>
      </pre>
    </figure>
  )
}
