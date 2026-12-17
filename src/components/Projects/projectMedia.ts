import type { StaticImageData } from "next/image"

import agackakanDesktop from "@/assets/projects/agackakan-tattoo-desktop.jpg"
import agackakanMobile from "@/assets/projects/agackakan-tattoo-mobile.jpg"
import akarsuDesktop from "@/assets/projects/akarsu-makine-desktop.jpg"
import akarsuMobile from "@/assets/projects/akarsu-makine-mobile.jpg"
import gencogluDesktop from "@/assets/projects/gencoglu-ergun-desktop.jpg"
import gencogluMobile from "@/assets/projects/gencoglu-ergun-mobile.jpg"
import sporcuDesktop from "@/assets/projects/sporcudiyetisyenim-desktop.jpg"
import sporcuMobile from "@/assets/projects/sporcudiyetisyenim-mobile.jpg"
import yildizDesktop from "@/assets/projects/yildiz-emre-desktop.jpg"
import yildizMobile from "@/assets/projects/yildiz-emre-mobile.jpg"

export interface ProjectMedia {
  /** Canlı sitenin 1440×900 masaüstü ekran görüntüsü. */
  desktop: StaticImageData
  /** Canlı sitenin 390×844 mobil ekran görüntüsü. */
  mobile: StaticImageData
  /** Kartta görünen alan adı; bağlantının gittiği adresten farklı olabilir. */
  domain?: string
}

/**
 * Proje görselleri koddan, slug ile eşlenir. Veritabanındaki image_url alanı bilerek boş
 * bırakılır: görseller bu sürümle birlikte yayına çıkar, canlı sitedeki eski sürüm
 * var olmayan bir dosyaya işaret etmez.
 */
export const PROJECT_MEDIA: Record<string, ProjectMedia> = {
  "akarsu-makine": { desktop: akarsuDesktop, mobile: akarsuMobile },
  // Site Vercel adresinde yayında; ziyaretçiye markanın kendi alan adı gösterilir.
  "agackakan-tattoo": { desktop: agackakanDesktop, mobile: agackakanMobile, domain: "agackakantattoo.com" },
  "yildiz-emre": { desktop: yildizDesktop, mobile: yildizMobile },
  sporcudiyetisyenim: { desktop: sporcuDesktop, mobile: sporcuMobile },
  "gencoglu-ergun": { desktop: gencogluDesktop, mobile: gencogluMobile },
}

/** Kartta gösterilecek alan adı: varsa elle verilen, yoksa canlı bağlantının alan adı. */
export function getDisplayDomain(slug: string, url: string | null): string | null {
  const override = PROJECT_MEDIA[slug]?.domain
  if (override) return override
  if (!url) return null
  try {
    return new URL(url).hostname.replace(/^www\./, "")
  } catch {
    return null
  }
}
