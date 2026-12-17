import { ArrowUpRight } from "lucide-react"
import { useTranslations } from "next-intl"

import { ContactForm } from "@/components/Contact/ContactForm"
import { EmailContact } from "@/components/Contact/EmailContact"
import { LocalTime } from "@/components/motion/LocalTime"
import { Magnetic } from "@/components/motion/Magnetic"
import { RollText } from "@/components/motion/RollText"
import { ScrollToSection } from "@/components/ScrollToSection/ScrollToSection"
import { SectionLabel } from "@/components/motion/SectionLabel"
import { renderAccent } from "@/lib/accent"

const socialLinks = [
  { label: "GitHub", href: "https://github.com/eryilmazyasin" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/eryilmazyasin/" },
] as const

export function Contact() {
  const t = useTranslations("Contact")

  return (
    <section aria-labelledby="contact-title" className="relative overflow-hidden px-5 pt-28 sm:px-8 sm:pt-40" id="contact">
      <div className="grid gap-8 lg:grid-cols-12">
        <SectionLabel className="lg:col-span-3" label={t("label")} />
        <h2
          data-chroma
          className="text-balance text-[clamp(3rem,8.4vw,9rem)] font-medium leading-[0.92] tracking-[-0.06em] lg:col-span-9"
          data-split
          id="contact-title"
        >
          {renderAccent(t("heading"))}
        </h2>
      </div>

      <div className="mt-20 grid gap-14 sm:mt-28 lg:grid-cols-12">
        <div className="flex flex-col gap-10 lg:col-span-4 lg:col-start-1" data-reveal>
          <p className="max-w-[38ch] text-pretty text-base leading-7 text-bone/75">{t("subtitle")}</p>
          <EmailContact />
          <Magnetic className="self-start" strength={0.4}>
            <a
              className="group/circle relative grid size-40 place-items-center overflow-hidden rounded-full bg-signal text-ink sm:size-48"
              href="mailto:info@yasineryilmaz.com"
            >
              <span aria-hidden="true" className="absolute inset-0 translate-y-full rounded-full bg-bone transition-transform duration-700 ease-expo group-hover/circle:translate-y-0" />
              <span className="relative flex flex-col items-center gap-1 text-sm font-medium">
                <ArrowUpRight aria-hidden="true" className="size-6 transition-transform duration-700 ease-expo group-hover/circle:rotate-45" />
                {t("circle")}
              </span>
            </a>
          </Magnetic>
        </div>

        <div className="rounded-[1.25rem] border border-line bg-ink-2/80 p-6 backdrop-blur sm:p-10 lg:col-span-7 lg:col-start-6" data-reveal data-reveal-delay={0.1}>
          <ContactForm />
        </div>
      </div>

      <footer className="mt-32 sm:mt-44">
        <div className="h-px bg-line" data-rule />
        <div className="grid gap-8 py-8 text-sm md:grid-cols-12">
          <div className="md:col-span-3">
            <p className="eyebrow">{t("localTime")}</p>
            <p className="mt-2 text-bone">
              <LocalTime /> <span className="text-ash">GMT+3</span>
            </p>
          </div>
          <nav aria-label={t("socialNavigationLabel")} className="md:col-span-4 md:col-start-5">
            <p className="eyebrow">{t("socials")}</p>
            <ul className="mt-2 flex gap-6">
              {socialLinks.map((link) => (
                <li key={link.label}>
                  <a className="roll-trigger inline-flex items-center gap-1 text-bone" href={link.href} rel="noreferrer" target="_blank">
                    <RollText text={link.label} />
                    <ArrowUpRight aria-hidden="true" className="size-3.5 text-signal" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex items-end justify-between gap-6 md:col-span-4 md:col-start-9">
            <p className="text-ash">{t("copyright")}</p>
            <ScrollToSection className="roll-trigger shrink-0 text-bone" targetId="top">
              <RollText text={`${t("backToTop")} ↑`} />
            </ScrollToSection>
          </div>
        </div>

        {/* Sayfanın sonunu mühürleyen dev imza; "y" harfinin kuyruğu da dahil tamamı görünür. */}
        <div aria-hidden="true" className="select-none overflow-x-clip pt-6">
          <p className="whitespace-nowrap pb-[0.12em] text-center text-[18.5vw] font-semibold leading-[0.8] tracking-[-0.07em] text-bone" data-chroma data-reveal>
            Eryılmaz<span className="text-signal">.</span>
          </p>
        </div>
      </footer>
    </section>
  )
}
