import Image from "next/image"

import type { ProjectMedia } from "@/components/Projects/projectMedia"

interface ProjectShowcaseProps {
  media: ProjectMedia
  domain: string | null
  title: string
}

/**
 * Projenin canlı sitesini bir sahne gibi kurar: arkada sitenin kendi renklerinden üretilmiş
 * bulanık bir ışık, önde kadrajdan taşan bir tarayıcı penceresi ve onun önünde süzülen bir telefon.
 * Ölçüler kapsayıcı genişliğine (cqw) bağlıdır; kompozisyon her kart boyutunda aynı kalır.
 */
export function ProjectShowcase({ media, domain, title }: ProjectShowcaseProps) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-ink-3 @container">
      {/* Ekran görüntüsünün küçük bulanık sürümü; her kart kendi sitesinin renk sıcaklığını taşır. */}
      <div
        aria-hidden="true"
        className="absolute -inset-[15%] bg-cover bg-center opacity-70 blur-2xl saturate-150"
        style={{ backgroundImage: `url(${media.desktop.blurDataURL})` }}
      />
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(120%_90%_at_30%_20%,transparent_0%,rgb(10_10_11/0.55)_55%,rgb(10_10_11/0.92)_100%)]" />
      <div aria-hidden="true" className="project-visual__grid absolute inset-0 opacity-70" />

      {/* Masaüstü: sağ kenardan taşan tarayıcı penceresi, galeriyle birlikte yavaşça kayar. */}
      <div className="absolute left-[8%] top-[16%] w-[104%]" data-parallax="5">
        <div className="overflow-hidden rounded-[1.2cqw] border border-white/10 bg-ink-2 shadow-[0_3cqw_7cqw_-1cqw_rgb(0_0_0/0.75)] transition-transform duration-[1.2s] ease-expo group-hover/card:-translate-y-[1.5cqw]">
          <div className="flex h-[4.4cqw] items-center gap-[0.9cqw] border-b border-white/[0.06] px-[1.8cqw]">
            <span className="size-[0.95cqw] rounded-full bg-white/15" />
            <span className="size-[0.95cqw] rounded-full bg-white/15" />
            <span className="size-[0.95cqw] rounded-full bg-white/15" />
            {domain && (
              <span className="ml-[9cqw] flex items-center gap-[0.8cqw] rounded-full bg-white/[0.05] px-[1.6cqw] py-[0.5cqw] font-mono text-[clamp(7px,1.55cqw,11px)] tracking-[0.04em] text-bone/70">
                <span className="size-[0.8cqw] rounded-full bg-signal" />
                {domain}
              </span>
            )}
          </div>
          <div className="relative aspect-[16/10] overflow-hidden">
            <Image
              alt={title}
              className="object-cover object-top transition-transform duration-[1.6s] ease-expo group-hover/card:scale-[1.035]"
              fill
              placeholder="blur"
              sizes="(min-width: 768px) 46vw, 92vw"
              src={media.desktop}
            />
          </div>
        </div>
      </div>

      {/* Mobil: tarayıcının önünde, galeriden daha hızlı kayan telefon; derinlik hissini bu fark verir. */}
      <div className="absolute bottom-[6%] right-[9%] w-[25%]" data-parallax="22">
        <div className="rounded-[3.4cqw] border-[0.35cqw] border-white/15 bg-black p-[0.55cqw] shadow-[0_4cqw_8cqw_-1cqw_rgb(0_0_0/0.85)] transition-transform duration-[1.2s] ease-expo group-hover/card:-translate-y-[3cqw] group-hover/card:-rotate-2">
          <div className="relative aspect-[600/1298] overflow-hidden rounded-[2.9cqw]">
            <Image
              alt=""
              className="object-cover object-top"
              fill
              placeholder="blur"
              sizes="(min-width: 768px) 12vw, 24vw"
              src={media.mobile}
            />
            <span aria-hidden="true" className="absolute left-1/2 top-[1.6%] h-[2.6%] w-[34%] -translate-x-1/2 rounded-full bg-black" />
          </div>
        </div>
      </div>
    </div>
  )
}
