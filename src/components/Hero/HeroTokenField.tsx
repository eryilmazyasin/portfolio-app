"use client"

import { useEffect, useRef } from "react"

import { heroState } from "@/lib/hero"
import { onIntroComplete } from "@/lib/intro"
import { prefersReducedMotion } from "@/lib/scroll"

// Alanın kelime dağarcığı: kullandığım teknolojiler, kodun kendisinden parçalar ve iş akışı. Proje alan adları
// ayrıca (props) gelir ve daha parlak "öne çıkan" kelimeler olarak serpiştirilir.
const VOCABULARY = [
  "next.js", "react", "typescript", "node.js", "postgresql", "docker", "tailwind", "gsap", "webgl", "glsl",
  "drizzle", "neon", "vercel", "lenis", "signalr", "tanstack", "axios", "mysql", "laravel", "scss", "jinja",
  "sonarqube", "zod", "eslint", "git", "figma", "const", "await", "async", "export", "import", "return",
  "interface", "type", "useEffect", "useRef", "useState", "useMemo", "=>", "{ }", "&&", "===", "...props",
  "<Hero />", "<HeroCode />", "<Projects />", "ship()", "deploy", "git push", "npm run dev", "200 OK",
  "GET /api", "POST", "localhost:3000", "main", "feat:", "fix:", "refactor:", ".tsx", ".ts", ".css", ".glsl",
  ".sql", "uniform", "vec3", "smoothstep", "fbm()", "mix()", "fetch()", "SELECT *", "JOIN", "INDEX", "cache",
  "edge", "ssr", "rsc", "a11y", "i18n", "seo", "60fps", "ui", "ux", "api", "ci/cd", "pixel", "grid", "motion",
  "type-safe", "prisma", "redis", "jwt", "oauth", "webhook", "cron", "queue", "stream", "suspense", "hydrate",
]

const MAX_DPR = 2
// İmlecin ısıttığı alanın yarıçapı (px) ve ısının yarılanma süresi (sn): iz yaklaşık bir saniyede söner.
const HEAT_RADIUS = 120
const HEAT_HALF_LIFE = 0.32
// Kendi kendine parlayan kelimeler: alan imleç olmadan da canlı durur.
const SPARKLE_EVERY = 0.09
const WAVE_DURATION = 1.9
// İsmin harfleri çevresinde kelimesiz bırakılan pay (em).
const NAME_PADDING = 0.06
const MASK_SCALE = 0.25

interface Token {
  text: string
  x: number
  y: number
  width: number
  /** Isınmamış hâldeki opaklık; öne çıkan kelimeler daha parlaktır. */
  base: number
  heat: number
}

interface Field {
  width: number
  height: number
  dpr: number
  font: string
  lineHeight: number
  firstY: number
  tokens: Token[]
  /** Her satırdaki kelimelerin indeksleri: imlecin çevresi yalnızca yakın satırlarda aranır. */
  rows: number[][]
}

/** Tohumlu rastgele sayı üreteci: yerleşim her açılışta ve her boyutta aynı kalır. */
function createRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

/** Öğenin sahneye göre konumu; offset zinciri intro transform'larından etkilenmez. */
function offsetIn(element: HTMLElement, root: HTMLElement) {
  let x = 0
  let y = 0
  let node: HTMLElement | null = element
  while (node && node !== root) {
    x += node.offsetLeft
    y += node.offsetTop
    node = node.offsetParent as HTMLElement | null
  }
  return { x, y }
}

/**
 * Kelimelerin giremeyeceği alanların düşük çözünürlüklü maskesi: ismin harfleri (biraz genişletilmiş) ve
 * tanıtım cümlesinin kutusu. Kelimeler harflerin etrafından akar, hiçbir kelime harfe ya da metne değmez.
 */
function createBlocker(section: HTMLElement, width: number, height: number) {
  const canvas = document.createElement("canvas")
  canvas.width = Math.ceil(width * MASK_SCALE)
  canvas.height = Math.ceil(height * MASK_SCALE)
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return () => false

  ctx.scale(MASK_SCALE, MASK_SCALE)
  ctx.fillStyle = "#fff"
  ctx.strokeStyle = "#fff"
  ctx.lineJoin = "round"

  const title = section.querySelector<HTMLElement>("#hero-title")
  const chars = title ? Array.from(title.querySelectorAll<HTMLElement>("[data-char]")) : []
  if (title && chars.length) {
    const style = getComputedStyle(chars[0])
    const fontSize = parseFloat(style.fontSize)
    const origin = offsetIn(title, section)
    ctx.font = `380 ${fontSize}px ${style.fontFamily}`
    ctx.lineWidth = fontSize * NAME_PADDING * 2
    const metrics = ctx.measureText("Yy")
    const ascent = metrics.fontBoundingBoxAscent
    const descent = metrics.fontBoundingBoxDescent
    chars.forEach((char) => {
      const x = origin.x + char.offsetLeft
      const y = origin.y + char.offsetTop + (char.offsetHeight - ascent - descent) / 2 + ascent
      ctx.fillText(char.textContent ?? "", x, y)
      ctx.strokeText(char.textContent ?? "", x, y)
    })
  }

  const tagline = section.querySelector<HTMLElement>("[data-hero-tagline]")
  if (tagline) {
    const { x, y } = offsetIn(tagline, section)
    ctx.fillRect(x - 24, y - 18, tagline.offsetWidth + 48, tagline.offsetHeight + 36)
  }

  const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height)
  return (x0: number, y0: number, x1: number, y1: number) => {
    const left = Math.max(0, Math.floor(x0 * MASK_SCALE))
    const right = Math.min(canvas.width - 1, Math.ceil(x1 * MASK_SCALE))
    const top = Math.max(0, Math.floor(y0 * MASK_SCALE))
    const bottom = Math.min(canvas.height - 1, Math.ceil(y1 * MASK_SCALE))
    for (let row = top; row <= bottom; row += 1) {
      for (let column = left; column <= right; column += 1) {
        if (data[(row * canvas.width + column) * 4 + 3] > 0) return true
      }
    }
    return false
  }
}

function buildField(section: HTMLElement, family: string, domains: string[]): Field | null {
  const width = section.clientWidth
  const height = section.clientHeight
  if (!width || !height) return null

  const isCompact = width < 640
  const fontSize = isCompact ? 11 : 12
  const lineHeight = isCompact ? 20 : 22
  const gap = isCompact ? 14 : 18
  const font = `${fontSize}px ${family}`
  const measure = document.createElement("canvas").getContext("2d")
  if (!measure) return null
  measure.font = font

  const widths = new Map<string, number>()
  const widthOf = (text: string) => {
    let value = widths.get(text)
    if (value === undefined) {
      value = measure.measureText(text).width
      widths.set(text, value)
    }
    return value
  }

  const isBlocked = createBlocker(section, width, height)
  const random = createRandom(1337)
  const tokens: Token[] = []
  const rows: number[][] = []
  const firstY = lineHeight / 2 + 2

  for (let y = firstY; y < height; y += lineHeight) {
    const row: number[] = []
    // Satırlar farklı yerden başlar; kelimeler alt alta hizalanıp sütun gibi görünmez.
    let x = -random() * 70
    while (x < width) {
      const isDomain = domains.length > 0 && random() < 0.035
      const text = isDomain
        ? domains[Math.floor(random() * domains.length)]
        : VOCABULARY[Math.floor(random() * VOCABULARY.length)]
      const tokenWidth = widthOf(text)
      const isFeatured = isDomain || random() < 0.07
      const base = isFeatured ? 0.17 + random() * 0.06 : 0.045 + random() * 0.05
      if (!isBlocked(x, y - fontSize / 2 - 3, x + tokenWidth, y + fontSize / 2 + 3)) {
        row.push(tokens.length)
        tokens.push({ text, x, y, width: tokenWidth, base, heat: 0 })
      }
      x += tokenWidth + gap
    }
    rows.push(row)
  }

  return { width, height, dpr: Math.min(window.devicePixelRatio || 1, MAX_DPR), font, lineHeight, firstY, tokens, rows }
}

function colorOf(token: Token) {
  // Isınan kelime önce kemik beyazına parlar; en sıcak olanlar sinyal rengine döner.
  const glow = Math.min(1, Math.max(0, (token.heat - 0.45) / 0.5))
  const eased = glow * glow * (3 - 2 * glow)
  const red = Math.round(236 - 236 * eased)
  const green = Math.round(235 + 16 * eased)
  const blue = Math.round(230 + 25 * eased)
  const alpha = token.base + (0.96 - token.base) * Math.min(1, token.heat * 1.3)
  return `rgba(${red}, ${green}, ${blue}, ${alpha.toFixed(3)})`
}

interface HeroTokenFieldProps {
  /** Canlı projelerin alan adları; alanın içinde daha parlak kelimeler olarak yer alır. */
  domains: string[]
}

/**
 * Hero'nun arkasındaki kelime alanı. Teknolojiler, kod parçaları ve proje alan adları
 * soluk bir mono ızgara olarak kumaşın üstünde durur ve ismin harflerinin etrafından akar. İmlecin geçtiği
 * kelimeler ısınıp parlar, en sıcakları sinyal rengine döner ve yaklaşık bir saniyede iz bırakarak söner.
 * İmleç olmadan da ara sıra kelimeler kendiliğinden parlar; açılışta alanın üstünden bir tarama dalgası geçer.
 */
export function HeroTokenField({ domains }: HeroTokenFieldProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const baseRef = useRef<HTMLCanvasElement>(null)
  const heatRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const root = rootRef.current
    const baseCanvas = baseRef.current
    const heatCanvas = heatRef.current
    const section = root?.closest("section")
    const base = baseCanvas?.getContext("2d")
    const heat = heatCanvas?.getContext("2d")
    if (!root || !baseCanvas || !heatCanvas || !section || !base || !heat) return

    const reduceMotion = prefersReducedMotion()
    const family = getComputedStyle(root).fontFamily
    const sparkleRandom = createRandom(7)
    const active = new Set<number>()
    const pointer = { x: 0, y: 0, hasPosition: false }
    const wave = { active: false, start: 0 }

    let field: Field | null = null
    let frameId = 0
    let buildId = 0
    let revealTimer = 0
    let lastTick = 0
    let sparkleClock = 0
    let isVisible = true
    let isEnabled = false
    let isDisposed = false

    function build() {
      buildId = 0
      if (isDisposed) return
      field = buildField(section!, family, domains)
      if (!field) return
      active.clear()

      const { width, height, dpr } = field
      for (const canvas of [baseCanvas!, heatCanvas!]) {
        canvas.width = Math.round(width * dpr)
        canvas.height = Math.round(height * dpr)
      }
      base!.setTransform(dpr, 0, 0, dpr, 0, 0)
      base!.font = field.font
      base!.textBaseline = "middle"
      field.tokens.forEach((token) => {
        base!.fillStyle = `rgba(236, 235, 230, ${token.base.toFixed(3)})`
        base!.fillText(token.text, token.x, token.y)
      })
      heat!.setTransform(dpr, 0, 0, dpr, 0, 0)
      heat!.font = field.font
      heat!.textBaseline = "middle"
      wake()
    }

    function scheduleBuild() {
      if (!buildId) buildId = requestAnimationFrame(build)
    }

    function wake() {
      if (!frameId && isVisible && !isDisposed) frameId = requestAnimationFrame(render)
    }

    /** Bir noktanın çevresindeki kelimeleri ısıtır; uzaklık kelimenin kutusuna göre ölçülür. */
    function heatAround(x: number, y: number) {
      if (!field) return
      const reach = Math.ceil(HEAT_RADIUS / field.lineHeight)
      const center = Math.round((y - field.firstY) / field.lineHeight)
      for (let rowIndex = center - reach; rowIndex <= center + reach; rowIndex += 1) {
        const row = field.rows[rowIndex]
        if (!row) continue
        for (const index of row) {
          const token = field.tokens[index]
          const dx = Math.max(token.x - x, 0, x - (token.x + token.width))
          const dy = Math.abs(token.y - y)
          const distance = Math.hypot(dx, dy)
          if (distance >= HEAT_RADIUS) continue
          const value = (1 - distance / HEAT_RADIUS) ** 1.6
          if (value > token.heat) {
            token.heat = value
            active.add(index)
          }
        }
      }
    }

    function render(now: number) {
      frameId = 0
      if (!field) return
      const seconds = lastTick ? Math.min(0.05, (now - lastTick) / 1000) : 1 / 60
      lastTick = now
      const isDiving = heroState.progress > 0.002
      root!.style.opacity = String(Math.max(0, 1 - heroState.progress * 4))

      if (isEnabled && !isDiving && !reduceMotion) {
        // Açılış taraması: hafif çapraz bir cephe soldan sağa geçer ve kelimeleri sırayla yakar.
        if (wave.active) {
          const progress = (now - wave.start) / (WAVE_DURATION * 1000)
          if (progress >= 1) {
            wave.active = false
          } else {
            const front = -240 + progress * (field.width + 480)
            field.tokens.forEach((token, index) => {
              const distance = Math.abs(token.x + token.y * 0.35 - front)
              if (distance < 70) {
                const value = 0.62 * (1 - distance / 70)
                if (value > token.heat) {
                  token.heat = value
                  active.add(index)
                }
              }
            })
          }
        }

        sparkleClock += seconds
        while (sparkleClock > SPARKLE_EVERY && field.tokens.length) {
          sparkleClock -= SPARKLE_EVERY
          const index = Math.floor(sparkleRandom() * field.tokens.length)
          const token = field.tokens[index]
          // Çoğu kıvılcım sessiz bir beyaz parıltıdır; arada bir kelime sinyal rengine kadar ısınır.
          const value = sparkleRandom() < 0.08 ? 0.8 : 0.22 + sparkleRandom() * 0.22
          if (value > token.heat) {
            token.heat = value
            active.add(index)
          }
        }
      }

      const decay = 0.5 ** (seconds / HEAT_HALF_LIFE)
      heat!.clearRect(0, 0, field.width, field.height)
      for (const index of active) {
        const token = field.tokens[index]
        token.heat *= decay
        if (token.heat < 0.012) {
          token.heat = 0
          active.delete(index)
          continue
        }
        heat!.fillStyle = colorOf(token)
        heat!.fillText(token.text, token.x, token.y)
      }

      const isIdle = active.size === 0 && (!isEnabled || reduceMotion || isDiving)
      if (isIdle) {
        lastTick = 0
        return
      }
      wake()
    }

    function handlePointer(event: PointerEvent) {
      if (!field || !isEnabled || heroState.progress > 0.002) return
      const rect = section!.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
        pointer.hasPosition = false
        return
      }
      // Hızlı harekette iz kopmasın diye önceki konumla arasındaki yol da ısıtılır.
      if (pointer.hasPosition) {
        const distance = Math.hypot(x - pointer.x, y - pointer.y)
        const steps = Math.min(24, Math.floor(distance / (HEAT_RADIUS * 0.35)))
        for (let step = 1; step <= steps; step += 1) {
          const t = step / (steps + 1)
          heatAround(pointer.x + (x - pointer.x) * t, pointer.y + (y - pointer.y) * t)
        }
      }
      heatAround(x, y)
      pointer.x = x
      pointer.y = y
      pointer.hasPosition = true
      wake()
    }

    function handleLeave() {
      pointer.hasPosition = false
    }

    const resizeObserver = new ResizeObserver(scheduleBuild)
    resizeObserver.observe(section)
    const title = section.querySelector<HTMLElement>("#hero-title")
    if (title) resizeObserver.observe(title)

    const visibility = new IntersectionObserver(([entry]) => {
      isVisible = entry.isIntersecting
      if (isVisible) wake()
    })
    visibility.observe(root)

    // İsim maskesi Geist ile, kelimeler Geist Mono ile ölçülür; ikisi de yüklenince alan kurulur.
    document.fonts.ready.then(scheduleBuild, scheduleBuild)

    const unsubscribe = onIntroComplete(() => {
      revealTimer = window.setTimeout(
        () => {
          root.dataset.revealed = ""
          isEnabled = true
          wave.active = !reduceMotion
          wave.start = performance.now()
          wake()
        },
        reduceMotion ? 0 : 1300
      )
    })

    window.addEventListener("pointermove", handlePointer, { passive: true })
    window.addEventListener("pointerdown", handlePointer, { passive: true })
    document.documentElement.addEventListener("pointerleave", handleLeave)
    window.addEventListener("scroll", wake, { passive: true })

    return () => {
      isDisposed = true
      unsubscribe()
      cancelAnimationFrame(frameId)
      cancelAnimationFrame(buildId)
      window.clearTimeout(revealTimer)
      resizeObserver.disconnect()
      visibility.disconnect()
      window.removeEventListener("pointermove", handlePointer)
      window.removeEventListener("pointerdown", handlePointer)
      document.documentElement.removeEventListener("pointerleave", handleLeave)
      window.removeEventListener("scroll", wake)
    }
  }, [domains])

  return (
    <div aria-hidden="true" className="token-field pointer-events-none absolute inset-0 font-mono" ref={rootRef}>
      <canvas className="token-field__base absolute inset-0 h-full w-full" ref={baseRef} />
      <canvas className="absolute inset-0 h-full w-full" ref={heatRef} />
    </div>
  )
}
