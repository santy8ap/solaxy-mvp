import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BRAND } from "@/config/brand";
import { remindersEnabled, verifyUnsubscribeToken } from "@/lib/email-preferences";
import { LegalFooter } from "@/components/legal/legal-footer";
import { UnsubscribeForm } from "@/components/legal/unsubscribe-form";
import { Logo } from "@/components/ui/logo";
import { ThemeSelector } from "@/components/ui/theme-selector";

export const metadata: Metadata = { title: "Darte de baja de los recordatorios", robots: { index: false, follow: false } };

async function Gate({ searchParams }: { searchParams: Promise<{ t?: string | string[] }> }) {
  const { t } = await searchParams;
  const token = typeof t === "string" ? t : "";
  const userId = verifyUnsubscribeToken(token);
  if (!userId) {
    return (
      <div>
        <h1 className="display text-[2.5rem] leading-tight sm:text-[3.25rem]">Este enlace no es válido</h1>
        <p className="mt-5 max-w-[60ch] leading-relaxed text-fog">
          Puede que esté incompleto. Abre de nuevo el enlace desde el correo, o apaga los recordatorios desde{" "}
          <Link href="/panel/perfil#correos" className="link">
            tu perfil
          </Link>
          .
        </p>
      </div>
    );
  }
  return <UnsubscribeForm token={token} alreadyOff={!(await remindersEnabled(userId))} />;
}

/** A donde lleva el enlace «Darme de baja» de cada recordatorio por correo. */
export default function BajaPage({ searchParams }: PageProps<"/baja">) {
  return (
    <>
      <main className="flex min-h-dvh flex-col">
        <div className="mx-auto flex h-[72px] w-full max-w-[1240px] items-center justify-between px-5 sm:px-8">
          <Link href="/" aria-label={`${BRAND.name}, inicio`}>
            <Logo />
          </Link>
          <ThemeSelector />
        </div>
        <div className="mx-auto flex w-full max-w-[760px] flex-1 items-center px-5 pb-20 pt-8 sm:px-8">
          <Suspense fallback={<div className="skeleton h-[260px] w-full" aria-busy="true" />}>
            <Gate searchParams={searchParams as Promise<{ t?: string | string[] }>} />
          </Suspense>
        </div>
      </main>
      <footer className="mx-auto w-full max-w-[1240px] px-5 pb-12 sm:px-8">
        <LegalFooter />
      </footer>
    </>
  );
}
