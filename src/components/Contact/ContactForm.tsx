"use client";

import { useActionState, useEffect, useRef } from 'react';

import { submitContactForm } from '@/actions/contact';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { CircleCheck, LoaderCircle, Send, TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { ContactActionResult } from "@/actions/contact.types";
const initialState: ContactActionResult | null = null;

export function ContactForm() {
  const t = useTranslations("Contact");
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, isPending] = useActionState(
    submitContactForm,
    initialState,
  );

  // Başarılı kayıt sonrasında uncontrolled form alanlarını DOM form API'siyle temizler.
  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form
      action={formAction}
      className="space-y-8 text-left"
      ref={formRef}
    >
      {/* Bot Tuzağı: Kullanıcı görmez, botlar doldurursa Action DB'ye kaydetmeden başarılı döner */}
      <div className="hidden" aria-hidden="true">
        <input type="text" name="botField" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="grid gap-8 sm:grid-cols-2">
        <div className="space-y-2">
          <label
            className="block font-mono text-[0.68rem] uppercase tracking-[0.14em] text-ash"
            htmlFor="name"
          >
            {t("nameLabel")}
          </label>
          <Input
            autoComplete="name"
            className="h-12 rounded-none border-0 border-b border-line bg-transparent px-0 text-base text-bone shadow-none transition-colors placeholder:text-ash/60 hover:border-bone/30 focus-visible:border-signal focus-visible:ring-0 dark:bg-transparent"
            id="name"
            maxLength={100}
            minLength={2}
            name="name"
            placeholder={t("namePlaceholder")}
            required
          />
        </div>

        <div className="space-y-2">
          <label
            className="block font-mono text-[0.68rem] uppercase tracking-[0.14em] text-ash"
            htmlFor="email"
          >
            {t("emailLabel")}
          </label>
          <Input
            autoComplete="email"
            className="h-12 rounded-none border-0 border-b border-line bg-transparent px-0 text-base text-bone shadow-none transition-colors placeholder:text-ash/60 hover:border-bone/30 focus-visible:border-signal focus-visible:ring-0 dark:bg-transparent"
            id="email"
            maxLength={254}
            name="email"
            placeholder={t("emailPlaceholder")}
            required
            type="email"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label
          className="block font-mono text-[0.68rem] uppercase tracking-[0.14em] text-ash"
          htmlFor="subject"
        >
          {t("subjectLabel")}
        </label>
        <Input
          className="h-12 rounded-none border-0 border-b border-line bg-transparent px-0 text-base text-bone shadow-none transition-colors placeholder:text-ash/60 hover:border-bone/30 focus-visible:border-signal focus-visible:ring-0 dark:bg-transparent"
          id="subject"
          maxLength={160}
          minLength={3}
          name="subject"
          placeholder={t("subjectPlaceholder")}
          required
        />
      </div>

      <div className="space-y-2">
        <label
          className="block font-mono text-[0.68rem] uppercase tracking-[0.14em] text-ash"
          htmlFor="message"
        >
          {t("messageLabel")}
        </label>
        <Textarea
          className="min-h-32 resize-y rounded-none border-0 border-b border-line bg-transparent px-0 py-3 text-base text-bone shadow-none transition-colors placeholder:text-ash/60 hover:border-bone/30 focus-visible:border-signal focus-visible:ring-0 dark:bg-transparent"
          id="message"
          maxLength={5000}
          minLength={10}
          name="message"
          placeholder={t("messagePlaceholder")}
          required
        />
      </div>

      {state && (
        <p
          aria-live="polite"
          className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
            state.success
              ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
              : "border-red-500/40 bg-red-500/10 text-red-300"
          }`}
        >
          {state.success ? (
            <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
          ) : (
            <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
          )}
          {state.success ? t("successMessage") : state.error}
        </p>
      )}

      <Button
        className="h-14 w-full rounded-full bg-bone px-6 text-sm font-semibold text-ink transition-colors duration-500 hover:bg-signal active:scale-[0.99] motion-reduce:transform-none"
        disabled={isPending}
        type="submit"
      >
        {isPending ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" />
        ) : (
          <Send aria-hidden="true" data-icon="inline-start" />
        )}
        {isPending ? t("submitting") : t("submitBtn")}
      </Button>
    </form>
  );
}
