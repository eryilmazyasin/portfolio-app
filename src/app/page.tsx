import { getLocale, getMessages } from "next-intl/server"

import { About } from "@/components/About/About"
import { Contact } from "@/components/Contact/Contact"
import { Experience } from "@/components/Experience/Experience"
import { Hero } from "@/components/Hero/Hero"
import { Cursor } from "@/components/motion/Cursor"
import { Preloader } from "@/components/motion/Preloader"
import { Reveals } from "@/components/motion/Reveals"
import { SignalChroma } from "@/components/motion/SignalChroma"
import { SmoothScroll } from "@/components/motion/SmoothScroll"
import { Navbar } from "@/components/Navbar/Navbar"
import { getDisplayDomain } from "@/components/Projects/projectMedia"
import { Projects } from "@/components/Projects/Projects"
import { Skills } from "@/components/Skills/Skills"
import { IntlProvider } from "@/providers/IntlProvider"
import { getGithubActivitySummary } from "@/services/github"
import { getPortfolioData } from "@/services/portfolio"

export default async function Home() {
  // Locale ve çeviri dosyaları cache'lenen portfolio verisinden bağımsız olarak paralel çözülür.
  const [locale, messages, { projects, experiences, skills }, activity] = await Promise.all([
    getLocale(),
    getMessages(),
    getPortfolioData(),
    // Açılış terminali katkı sayısını yazar; GitHub'a ulaşılamazsa satır gösterilmez, sayfa yine açılır.
    getGithubActivitySummary().catch(() => null),
  ])
  const activeLocale = locale === "tr" ? "tr" : "en"
  // Liste en yeniden eskiye sıralı geldiği için ilk canlı proje, hero kod panelindeki "latest" değeridir.
  const latest = projects.find((project) => project.liveUrl)
  const latestLabel = latest ? getDisplayDomain(latest.slug, latest.liveUrl) : null
  const latestProject = latest?.liveUrl && latestLabel ? { label: latestLabel, href: latest.liveUrl } : null
  // Canlı projelerin alan adları hero'daki kelime alanında öne çıkan kelimeler olarak yer alır.
  const domains = projects
    .map((project) => getDisplayDomain(project.slug, project.liveUrl))
    .filter((domain): domain is string => Boolean(domain))

  return (
    <IntlProvider locale={activeLocale} messages={messages}>
      <Preloader contributions={activity?.totalContributions ?? null} projectCount={projects.length} />
      <SmoothScroll />
      <Reveals />
      <SignalChroma />
      <Cursor />
      <div aria-hidden="true" className="grain" />

      <div className="relative min-h-dvh bg-ink text-bone">
        <Navbar />
        <main>
          <Hero latestProject={latestProject} projectCount={projects.length} domains={domains} />
          <About />
          <Skills skills={skills} />
          <Projects locale={activeLocale} projects={projects} />
          <Experience experiences={experiences} locale={activeLocale} />
          <Contact />
        </main>
      </div>
    </IntlProvider>
  )
}
