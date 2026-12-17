"use client"

import { useLocale, useTranslations } from "next-intl"
import { usePathname, useRouter } from "next/navigation"


const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365

export function LanguageSwitcher() {
  const locale = useLocale()
  const pathname = usePathname()
  const router = useRouter()
  const t = useTranslations("LanguageSwitcher")

  function toggleLanguage() {
    const nextLocale = locale === "en" ? "tr" : "en"

    // Tercihi temiz URL yapısını değiştirmeden bir yıl boyunca tarayıcıda saklar.
    document.cookie = `NEXT_LOCALE=${nextLocale}; path=/; max-age=${ONE_YEAR_IN_SECONDS}; SameSite=Lax`

    // SEO dil rotasındayken URL segmentini de değiştirir; kök rotada cookie tabanlı temiz yapı korunur.
    if (/^\/(en|tr)(\/|$)/.test(pathname)) {
      router.push(pathname.replace(/^\/(en|tr)(?=\/|$)/, `/${nextLocale}`))
      return
    }

    router.refresh()
  }

  const nextLocale = locale === "en" ? "TR" : "EN"

  return (
    <button
      aria-label={t("switchTo", { locale: nextLocale })}
      className="font-mono text-[0.7rem] uppercase tracking-[0.16em]"
      onClick={toggleLanguage}
      type="button"
    >
      <span className={locale === "en" ? "opacity-100" : "opacity-40 transition-opacity hover:opacity-100"}>EN</span>
      <span className="mx-1.5 opacity-40">/</span>
      <span className={locale === "tr" ? "opacity-100" : "opacity-40 transition-opacity hover:opacity-100"}>TR</span>
    </button>
  )
}
