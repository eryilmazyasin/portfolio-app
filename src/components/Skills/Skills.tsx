import { useTranslations } from "next-intl"

import { VelocityMarquee } from "@/components/Skills/VelocityMarquee"
import type { SkillsProps } from "@/components/Skills/Skills.types"
import { SectionLabel } from "@/components/motion/SectionLabel"
import {
  getCategoryPresentation,
  groupSkillsByCategory,
} from "@/components/Skills/Skills.utils"
import { renderAccent } from "@/lib/accent"

export function Skills({ skills }: SkillsProps) {
  const t = useTranslations("Skills")
  const skillGroups = groupSkillsByCategory(skills)
  const featured = skills.filter((skill) => skill.isFeatured).map((skill) => skill.name)
  const half = Math.ceil(featured.length / 2)

  return (
    <section aria-labelledby="skills-title" className="relative overflow-hidden py-28 sm:py-40" id="skills">
      <div className="px-5 sm:px-8">
        <div className="grid gap-8 lg:grid-cols-12">
          <SectionLabel className="lg:col-span-3" label={t("label")} />
          <h2
          data-chroma
            className="text-balance text-[clamp(2.6rem,6vw,6rem)] font-medium leading-[0.95] tracking-[-0.055em] lg:col-span-9"
            data-split
            id="skills-title"
          >
            {renderAccent(t("heading"))}
          </h2>
        </div>
      </div>

      <div className="mt-20 space-y-2 sm:mt-28">
        <VelocityMarquee items={featured.slice(0, half)} />
        <VelocityMarquee direction={-1} items={featured.slice(half)} outlined />
      </div>

      <div className="mt-20 px-5 sm:mt-28 sm:px-8">
        <div className="h-px bg-line" data-rule />
        <div className="grid gap-x-8 gap-y-12 pt-10 sm:grid-cols-2 lg:grid-cols-4">
          {skillGroups.map((group, index) => {
            const presentation = getCategoryPresentation(group.category)

            return (
              <article data-reveal data-reveal-delay={index * 0.08} key={group.category}>
                <p className="font-mono text-[0.7rem] text-signal">0{index + 1}</p>
                <h3 className="mt-3 text-2xl font-medium tracking-[-0.04em] text-bone">
                  {presentation ? t(presentation.titleKey) : group.category}
                </h3>
                <p className="mt-2 max-w-[32ch] text-sm leading-6 text-ash">
                  {presentation ? t(presentation.descriptionKey) : t("otherDesc")}
                </p>
                <ul className="mt-6 flex flex-wrap gap-1.5">
                  {group.items.map((skill) => (
                    <li
                      className="rounded-full border border-line px-3 py-1 text-xs text-bone/80 transition-colors duration-300 hover:border-signal hover:text-bone"
                      key={skill.id}
                    >
                      {skill.name}
                    </li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
