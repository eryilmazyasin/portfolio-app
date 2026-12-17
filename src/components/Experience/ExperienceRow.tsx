"use client"

import { useId, useRef, useState, type PointerEvent, type ReactNode } from "react"
import { Plus } from "lucide-react"

interface ExperienceRowProps {
  index: number
  company: string
  role: string
  period: string
  meta: string
  /** Satır kapalıyken de görünen kısa vurgu (ör. kendi freelance projesi olduğu). */
  note?: string
  toggleLabel: string
  children: ReactNode
}

/**
 * Tıklandığında akordeon gibi açılan deneyim satırı. Hover sakin tutulur: hiçbir metin yer değiştirmez,
 * satır hafifçe aydınlanır ve yalnızca aç/kapa düğmesi sinyal rengini alır.
 * grid-template-rows 0fr → 1fr geçişi, yükseklik ölçmeden akıcı bir açılma sağlar.
 */
export function ExperienceRow({ index, company, role, period, meta, note, toggleLabel, children }: ExperienceRowProps) {
  const [isOpen, setIsOpen] = useState(index === 0)
  const panelId = useId()
  const dotsRef = useRef<HTMLSpanElement>(null)

  // Nokta ızgarasındaki ışık imleci izler; konum CSS değişkeniyle verilir, React yeniden render etmez.
  function handlePointerMove(event: PointerEvent<HTMLLIElement>) {
    const dots = dotsRef.current
    if (!dots || event.pointerType === "touch") return
    const rect = dots.getBoundingClientRect()
    dots.style.setProperty("--dot-x", `${event.clientX - rect.left}px`)
    dots.style.setProperty("--dot-y", `${event.clientY - rect.top}px`)
  }

  return (
    <li className="group/row relative border-b border-line" data-reveal onPointerMove={handlePointerMove}>
      {/* Satırın sağ yarısındaki nokta ızgarası; sola doğru söner, hover'da imlecin çevresi sinyal rengine döner. */}
      <span aria-hidden="true" className="exp-dots pointer-events-none absolute inset-y-0 right-0 w-[62%] md:w-[48%]" ref={dotsRef}>
        <span className="exp-dots__glow" />
      </span>

      <button
        aria-controls={panelId}
        aria-expanded={isOpen}
        className="relative -mx-4 grid w-[calc(100%+2rem)] grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 rounded-2xl px-4 py-8 text-left transition-colors duration-500 hover:bg-bone/[0.035] md:grid-cols-12 md:py-10"
        onClick={() => setIsOpen((value) => !value)}
        type="button"
      >
        <span className="relative font-mono text-[0.72rem] uppercase tracking-[0.14em] text-ash transition-colors duration-500 group-hover/row:text-bone/80 md:col-span-2">
          {period}
        </span>
        <span
          data-chroma
          className="relative col-span-2 row-start-2 text-[clamp(2.2rem,5.2vw,5.4rem)] font-medium leading-[0.95] tracking-[-0.055em] text-bone md:col-span-6 md:row-start-auto">
          {company}
        </span>
        <span className="relative col-span-2 row-start-3 text-sm text-bone/70 md:col-span-3 md:row-start-auto">
          {role}
          <span className="mt-1 block font-mono text-[0.66rem] uppercase tracking-[0.12em] text-ash">
            {meta}
          </span>
          {note ? (
            <span className="mt-2.5 flex items-start gap-2 font-mono text-[0.66rem] uppercase leading-[1.5] tracking-[0.12em] text-signal">
              <span aria-hidden="true" className="mt-[0.4em] size-1.5 shrink-0 rounded-full bg-signal" />
              {note}
            </span>
          ) : null}
        </span>
        <span className="sr-only">{toggleLabel}</span>
        <span className="relative col-start-2 row-start-1 flex justify-end md:col-span-1 md:col-start-auto md:row-start-auto">
          <span className="grid size-11 place-items-center rounded-full border border-line bg-ink transition-colors duration-500 group-hover/row:border-signal/60">
            <Plus
              aria-hidden="true"
              className={`size-4 text-bone transition-[color,rotate] duration-700 ease-expo group-hover/row:text-signal ${isOpen ? "rotate-45" : ""}`}
            />
          </span>
        </span>
      </button>

      <div
        className={`grid transition-[grid-template-rows] duration-700 ease-expo ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
        id={panelId}
      >
        <div className="overflow-hidden">{children}</div>
      </div>
    </li>
  )
}
