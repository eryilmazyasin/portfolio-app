import { useTranslations } from "next-intl"

import { ExperienceRow } from "@/components/Experience/ExperienceRow"
import type { ExperienceProps } from "@/components/Experience/Experience.types"
import { SectionLabel } from "@/components/motion/SectionLabel"
import { renderAccent } from "@/lib/accent"

const experienceTechnologies: Record<string, readonly string[]> = {
  "Hotel Management Automation": [
    "React.js", "TypeScript", "Node.js", "TanStack Query", "Axios", "MySQL",
  ],
  Metus: [
    "React.js", "Next.js", "TypeScript", "TanStack Query", "SignalR", "Docker", "SonarQube",
  ],
  Akinon: ["JavaScript", "HTML5", "CSS3", "SCSS", "Python / Jinja"],
  "Detroit Digital": ["HTML5", "CSS3", "JavaScript", "PHP", "Laravel", "WordPress"],
}

export function Experience({ experiences, locale }: ExperienceProps) {
  const t = useTranslations("Experience")
  // Kayda (veritabanına) dokunmadan, şirkete bağlı ek notlar: satırda kısa rozet, açılınca tam cümle.
  const notes: Record<string, { badge: string; detail: string }> = {
    "Hotel Management Automation": { badge: t("hotelBadge"), detail: t("hotelDetail") },
  }

  return (
    <section aria-labelledby="experience-title" className="relative px-5 py-28 sm:px-8 sm:py-40" id="experience">
      <div className="grid gap-8 lg:grid-cols-12">
        <SectionLabel className="lg:col-span-3" label={t("label")} />
        <h2
          data-chroma
          className="text-balance text-[clamp(2.6rem,6vw,6rem)] font-medium leading-[0.95] tracking-[-0.055em] lg:col-span-9"
          data-split
          id="experience-title"
        >
          {renderAccent(t("heading"))}
        </h2>
      </div>

      <ol className="mt-20 border-t border-line sm:mt-28">
        {experiences.map((experience, index) => {
          const role = locale === "tr" ? experience.roleTr : experience.roleEn
          const description = locale === "tr" ? experience.descriptionTr : experience.descriptionEn
          const note = notes[experience.company]
          const descriptionLines = [
            ...(note ? [note.detail] : []),
            ...description.split("\n").map((line) => line.trim().replace(/^•\s*/, "")).filter(Boolean),
          ]
          const technologies = experienceTechnologies[experience.company] ?? []
          const period = experience.isCurrent
            ? `${experience.startDate} — ${t("present")}`
            : [experience.startDate, experience.endDate].filter(Boolean).join(" — ")
          const meta = [experience.location, experience.type].filter(Boolean).join(" · ")

          return (
            <ExperienceRow
              company={experience.company}
              index={index}
              key={experience.company}
              meta={meta}
              note={note?.badge}
              period={period}
              role={role}
              toggleLabel={t("toggle")}
            >
              <div className="relative grid gap-8 pb-12 md:grid-cols-12">
                <ul className="space-y-3 text-[0.95rem] leading-7 text-bone/80 md:col-span-6 md:col-start-3">
                  {descriptionLines.map((line) => (
                    <li className="flex gap-3" key={line}>
                      <span aria-hidden="true" className="mt-3 h-px w-4 shrink-0 bg-signal" />
                      {line}
                    </li>
                  ))}
                </ul>
                <ul className="flex flex-wrap content-start gap-1.5 md:col-span-3 md:col-start-10">
                  {technologies.map((technology) => (
                    <li className="rounded-full border border-line bg-ink px-2.5 py-1 font-mono text-[0.66rem] uppercase tracking-[0.08em] text-bone/70" key={technology}>
                      {technology}
                    </li>
                  ))}
                </ul>
              </div>
            </ExperienceRow>
          )
        })}
      </ol>
    </section>
  )
}
