import { useTranslations } from "next-intl"

import { HeroCanvas } from "@/components/Hero/HeroCanvas"
import { HeroCode } from "@/components/Hero/HeroCode"
import { HeroName } from "@/components/Hero/HeroName"
import { HeroStage } from "@/components/Hero/HeroStage"
import { HeroTokenField } from "@/components/Hero/HeroTokenField"
import { Scramble } from "@/components/motion/Scramble"
import { renderAccent } from "@/lib/accent"

// Scroll dalışı "Eryılmaz" kelimesindeki noktasız "ı" ile "l" arasındaki boşluktan geçer.
const DIVE_PIVOT = { line: 1, char: 3 }

// Kod panelindeki teknoloji listesi; panelin dar ekranlarda tek satıra sığması için kısa tutulur.
const STACK = ["Next.js", "React", "Node.js"]

interface HeroProps {
  /** En son yayına çıkan proje; kod panelindeki `latest` satırı bu siteye bağlanır. */
  latestProject: { label: string; href: string } | null
  projectCount: number
  /** Kumaşın üstündeki kelime alanında daha parlak duran proje alan adları. */
  domains: string[]
}

export function Hero({ latestProject, projectCount, domains }: HeroProps) {
  const t = useTranslations("Hero")
  const roles = [t("role1"), t("role2"), t("role3"), t("role4")]

  return (
    <HeroStage>
      <HeroCanvas />
      <HeroTokenField domains={domains} />

      <div className="relative z-10 flex flex-1 flex-col px-5 pb-6 pt-24 [text-shadow:0_1px_18px_rgb(10_10_11/0.55)] sm:px-8 sm:pb-8 sm:pt-28 [@media(min-width:64rem)_and_(max-height:43.75rem)]:pt-24" data-hero-content>
        {/*
         * Kompozisyon Türkçe okuma akışını izler: kod paneli sol üstte başlar, tanıtım cümlesi sağda ismin
         * hemen üstünde durur, isim de en altta soldan sağa tek satır olarak sahneyi kenardan kenara taşır.
         */}
        <div className="mb-10 w-full max-w-[27rem] lg:mb-6 lg:w-[min(40vw,36rem)] lg:max-w-none" data-hero-meta>
          <div data-hero-fade>
            <HeroCode latest={latestProject} projectCount={projectCount} roles={roles} stack={STACK} />
            <p className="sr-only">{roles.join(", ")}</p>
          </div>
        </div>

        <div className="relative mt-auto pt-4 @container">
          {/*
           * Masaüstünde punto, "Yasin Eryılmaz" satırı (≈5.82em) kapsayıcıyı tam dolduracak şekilde
           * genişlikten hesaplanır; dar ekranlarda soyad alt satıra, yine sola hizalı kırılır.
           */}
          <div className="relative text-[clamp(4.6rem,26vw,24rem)] lg:text-[length:min(100cqw/5.86,26rem)]" data-hero-name>
            <HeroName firstName="Yasin" lastName="Eryılmaz" pivot={DIVE_PIVOT} />
          </div>

          {/* Masaüstünde ismin sağ ucunun üstüne oturur; sol üstteki panelle çapraz bir okuma hattı kurar. */}
          <div className="mt-6 lg:absolute lg:bottom-full lg:right-0 lg:mb-[clamp(1.25rem,3.5svh,2.75rem)] lg:mt-0 lg:w-[clamp(19rem,27vw,30rem)]" data-hero-meta>
            <p className="max-w-[44ch] text-pretty text-base leading-7 text-bone/85 lg:text-[clamp(1rem,1.22vw,1.25rem)] lg:leading-[1.5]" data-hero-fade data-hero-tagline>
              {renderAccent(t("tagline"))}
            </p>
          </div>
        </div>

        <div data-hero-meta>
          <div className="mt-6 h-px bg-line" data-hero-rule />
        </div>

        <div className="mt-4 hidden justify-end md:flex" data-hero-meta>
          <span className="flex items-center gap-4 font-mono text-[0.7rem] uppercase tracking-[0.16em] text-ash" data-hero-fade>
            <Scramble delay={1200} text={t("scroll")} />
            <span aria-hidden="true" className="scroll-line block h-10 w-px bg-line" />
          </span>
        </div>
      </div>
    </HeroStage>
  )
}
