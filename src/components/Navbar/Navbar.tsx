import { useTranslations } from "next-intl"

import { LanguageSwitcher } from "@/components/LanguageSwitcher"
import { RollText } from "@/components/motion/RollText"
import { MobileNavigation } from "@/components/Navbar/MobileNavigation"
import { NavbarShell } from "@/components/Navbar/NavbarShell"
import { navigationItems } from "@/components/Navbar/navigation"
import { ScrollToSection } from "@/components/ScrollToSection/ScrollToSection"

export function Navbar() {
  const t = useTranslations("Navbar")

  return (
    <NavbarShell>
      <div className="pointer-events-auto flex h-20 items-center justify-end text-[0.82rem]">
        <div className="flex items-center gap-7">
          <nav aria-label={t("mainNavigationLabel")} className="hidden items-center gap-6 lg:flex">
            {navigationItems.map((item) => (
              <ScrollToSection className="roll-trigger" key={item.targetId} targetId={item.targetId}>
                <RollText text={t(item.key)} />
              </ScrollToSection>
            ))}
          </nav>
          <LanguageSwitcher />
          <ScrollToSection
            className="roll-trigger hidden border-b border-white/60 pb-0.5 font-medium lg:inline-flex"
            targetId="contact"
          >
            <RollText text={t("contact")} />
          </ScrollToSection>
          <MobileNavigation />
        </div>
      </div>
    </NavbarShell>
  )
}
