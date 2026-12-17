import { getTranslations } from "next-intl/server"

import { ScrollWords } from "@/components/About/ScrollWords"
import { SectionLabel } from "@/components/motion/SectionLabel"
import { splitAccentWords } from "@/lib/accent"
import { getYearsOfExperience } from "@/lib/experience"

export async function About() {
  const t = await getTranslations("About")
  const yearsOfExperience = getYearsOfExperience()

  return (
    <section aria-labelledby="about-title" className="relative px-5 py-28 sm:px-8 sm:py-40" id="about">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-3">
          <SectionLabel label={t("label")} />
          <h2 className="sr-only" id="about-title">
            {t("label")}
          </h2>
        </div>
        <div className="lg:col-span-9">
          <ScrollWords words={splitAccentWords(t("manifesto", { years: yearsOfExperience }))} />
        </div>
      </div>
    </section>
  )
}
