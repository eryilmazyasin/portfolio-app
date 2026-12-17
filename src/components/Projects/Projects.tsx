import { ArrowUpRight } from "lucide-react"
import { useTranslations } from "next-intl"

import { RollText } from "@/components/motion/RollText"
import { getDisplayDomain, PROJECT_MEDIA } from "@/components/Projects/projectMedia"
import { ProjectShowcase } from "@/components/Projects/ProjectShowcase"
import { ProjectsRail } from "@/components/Projects/ProjectsRail"
import type { ProjectsProps } from "@/components/Projects/Projects.types"
import { SectionLabel } from "@/components/motion/SectionLabel"
import { renderAccent } from "@/lib/accent"

const GITHUB_PROFILE_URL = "https://github.com/eryilmazyasin"

// Canlı ekran görüntüsü olmayan projeler bu paletlerden üretilen tipografik bir kapak alır.
// Tüm kartlar aynı sinyal ailesinden beslenir; renk cümbüşü yerine tutarlı bir imza.
const PROJECT_PALETTES = [
  ["#00fbff", "#0b4a4f"],
  ["#ecebe6", "#00fbff"],
  ["#00b3bd", "#5d6b6d"],
  ["#00fbff", "#1f4dff"],
  ["#9ffcff", "#0a5a60"],
  ["#00fbff", "#ecebe6"],
] as const

export function Projects({ locale, projects }: ProjectsProps) {
  const t = useTranslations("Projects")

  const header = (
    <div className="grid gap-8 lg:grid-cols-12">
      <SectionLabel className="lg:col-span-3" label={t("label")} />
      <h2
          data-chroma
        className="text-balance text-[clamp(2.6rem,6vw,6rem)] font-medium leading-[0.95] tracking-[-0.055em] lg:col-span-9"
        data-split
        id="projects-title"
      >
        {renderAccent(t("heading"))}
      </h2>
    </div>
  )

  return (
    <section aria-labelledby="projects-title" className="relative" id="projects">
      <ProjectsRail header={header} total={projects.length}>
        {projects.map((project, index) => {
          const title = locale === "tr" ? project.titleTr : project.titleEn
          const summary = locale === "tr"
            ? project.summaryTr ?? project.descriptionTr
            : project.summaryEn ?? project.descriptionEn
          const [colorA, colorB] = PROJECT_PALETTES[index % PROJECT_PALETTES.length]
          const primaryUrl = project.liveUrl ?? project.githubUrl
          const [shortTitle] = title.split(" — ")
          const media = PROJECT_MEDIA[project.slug]
          const domain = getDisplayDomain(project.slug, project.liveUrl)

          return (
            <article
              className="group/card relative flex shrink-0 flex-col overflow-hidden rounded-[1.25rem] border border-line bg-ink-2 will-change-transform md:h-[min(60svh,620px)] md:w-[min(74vw,1080px)] md:flex-row"
              data-project-card
              data-tilt
              key={project.slug}
            >
              <a
                aria-hidden="true"
                className="relative block aspect-[4/3] overflow-hidden md:aspect-auto md:h-full md:w-[58%]"
                data-cursor="view"
                data-cursor-label={t("viewCursor")}
                href={primaryUrl ?? GITHUB_PROFILE_URL}
                rel="noreferrer"
                tabIndex={-1}
                target="_blank"
              >
                {media ? (
                  <ProjectShowcase domain={domain} media={media} title={title} />
                ) : (
                  <>
                    <div className="absolute inset-0 bg-ink-3 transition-transform duration-[1.4s] ease-expo group-hover/card:scale-[1.06]">
                      <div
                        className="project-visual__blob project-visual__blob--a left-[8%] top-[10%] size-[60%]"
                        style={{ background: colorA, opacity: 0.55 }}
                      />
                      <div
                        className="project-visual__blob project-visual__blob--b bottom-[4%] right-[6%] size-[55%]"
                        style={{ background: colorB, opacity: 0.45 }}
                      />
                      <div className="project-visual__grid absolute inset-0" />
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center" data-parallax>
                      <span className="select-none font-mono text-[clamp(8rem,20vw,20rem)] font-light leading-none tracking-[-0.08em] text-bone/90 mix-blend-overlay">
                        {shortTitle.charAt(0)}
                      </span>
                    </div>
                  </>
                )}
                <div className="absolute inset-x-5 top-5 flex justify-between font-mono text-[0.68rem] uppercase tracking-[0.14em] text-bone/70">
                  <span>{String(index + 1).padStart(2, "0")}</span>
                  <span>{project.techStack[0]}</span>
                </div>
              </a>

              <div className="flex flex-1 flex-col p-6 sm:p-8 md:w-[42%]">
                <h3 className="text-[clamp(1.75rem,2.6vw,2.75rem)] font-medium leading-[1.02] tracking-[-0.045em] text-bone">
                  {title}
                </h3>
                <p className="mt-5 text-sm leading-6 text-ash sm:text-[0.95rem] sm:leading-7">{summary}</p>
                <ul className="mt-6 flex flex-wrap gap-1.5">
                  {project.techStack.map((technology) => (
                    <li className="rounded-full border border-line px-2.5 py-1 font-mono text-[0.66rem] uppercase tracking-[0.08em] text-bone/70" key={technology}>
                      {technology}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto flex flex-wrap gap-x-7 gap-y-3 pt-8 text-sm font-medium">
                  {project.liveUrl && (
                    <a
                      aria-label={t("liveDemoAria", { project: title })}
                      className="roll-trigger inline-flex items-center gap-1.5 text-bone"
                      href={project.liveUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <RollText text={domain ?? t("liveDemo")} />
                      <ArrowUpRight aria-hidden="true" className="size-4 text-signal" />
                    </a>
                  )}
                  {project.githubUrl && (
                    <a
                      aria-label={t("githubAria", { project: title })}
                      className="roll-trigger inline-flex items-center gap-1.5 text-bone"
                      href={project.githubUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      <RollText text={t("github")} />
                      <ArrowUpRight aria-hidden="true" className="size-4 text-signal" />
                    </a>
                  )}
                  {!project.liveUrl && !project.githubUrl && (
                    <span className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-ash">{t("private")}</span>
                  )}
                </div>
              </div>

              <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500" data-glare />
            </article>
          )
        })}

        {/* Galerinin sonu: yayından kalkmış işleri bir "404" arşiv notuyla anar, daha fazlası için GitHub'a yönlendirir. */}
        <article className="relative flex min-h-[26rem] shrink-0 flex-col rounded-[1.25rem] border border-line bg-ink-2 p-8 md:h-[min(60svh,620px)] md:w-[min(36vw,480px)]">
          <p className="font-mono text-[0.7rem] uppercase tracking-[0.16em] text-ash">{t("archiveLabel")}</p>
          <div className="mt-auto">
            <p aria-hidden="true" className="font-mono text-[clamp(4.5rem,8vw,7.5rem)] font-light leading-[0.85] tracking-[-0.08em] text-bone">
              404
              <span className="caret ml-[0.06em] inline-block h-[0.72em] w-[0.36em] bg-signal" />
            </p>
            <p className="mt-3 font-mono text-[0.78rem] text-signal">{t("archiveNote")}</p>
            <p className="mt-6 text-pretty text-[0.95rem] leading-7 text-ash">{t("archiveText")}</p>
          </div>
          <a
            className="roll-trigger mt-8 inline-flex items-center gap-1.5 self-start text-sm font-medium text-bone"
            data-cursor="view"
            data-cursor-label="GitHub"
            href={GITHUB_PROFILE_URL}
            rel="noreferrer"
            target="_blank"
          >
            <RollText text={t("archiveLink")} />
            <ArrowUpRight aria-hidden="true" className="size-4 text-signal" />
          </a>
        </article>
      </ProjectsRail>
    </section>
  )
}
