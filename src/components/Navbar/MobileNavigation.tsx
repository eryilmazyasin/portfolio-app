"use client"

import { ArrowUpRight } from "lucide-react"
import { useTranslations } from "next-intl"

import { navigationItems } from "@/components/Navbar/navigation"
import { ScrollToSection } from "@/components/ScrollToSection/ScrollToSection"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"

export function MobileNavigation() {
  const t = useTranslations("Navbar")

  return (
    <Sheet>
      <SheetTrigger
        render={
          <button
            aria-label={t("openMenu")}
            className="font-mono text-[0.7rem] uppercase tracking-[0.16em] lg:hidden"
            type="button"
          />
        }
      >
        {t("menu")}
      </SheetTrigger>

      <SheetContent className="w-full border-l-line bg-ink p-0 text-bone sm:max-w-md">
        <SheetHeader className="border-b border-line px-6 py-6">
          <SheetTitle className="eyebrow">{t("navigationTitle")}</SheetTitle>
          <SheetDescription className="sr-only">{t("navigationDescription")}</SheetDescription>
        </SheetHeader>

        <nav aria-label={t("mobileNavigationLabel")} className="flex flex-col px-6 py-4">
          {[...navigationItems, { key: "contact", targetId: "contact" } as const].map((item, index) => (
            <SheetClose
              key={item.targetId}
              nativeButton
              render={
                <ScrollToSection
                  className="flex items-center justify-between border-b border-line py-5 text-left text-4xl font-medium tracking-[-0.05em] text-bone"
                  targetId={item.targetId}
                />
              }
            >
              <span>
                <span className="mr-3 align-top font-mono text-[0.65rem] tracking-[0.1em] text-signal">0{index + 1}</span>
                {t(item.key)}
              </span>
              <ArrowUpRight aria-hidden="true" className="size-5 text-ash" />
            </SheetClose>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  )
}
