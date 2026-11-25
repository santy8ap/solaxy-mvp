import type { Metadata } from "next";
import Link from "next/link";
import { BRAND } from "@/config/brand";
import { LegalFooter } from "@/components/legal/legal-footer";
import { Logo } from "@/components/ui/logo";
import { ThemeSelector } from "@/components/ui/theme-selector";

export const metadata: Metadata = { title: "Cuenta eliminada", robots: { index: false, follow: false } };

/** A donde llega quien elimina su cuenta desde su perfil. */
export default function CuentaEliminadaPage() {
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
          <div>
            <h1 className="display text-[2.5rem] leading-tight sm:text-[3.25rem]">Eliminamos tu cuenta</h1>
            <p className="mt-5 max-w-[62ch] leading-relaxed text-fog">
              Cerramos tu sesión y quitamos tu acceso, tu correo, tu celular, tu foto y tu wallet. Si pagaste algún mes, conservamos tu nombre, tu documento y tus movimientos durante el tiempo que
              exigen las normas contables y tributarias; si nunca pagaste, borramos también tus datos personales.
            </p>
            <p className="mt-4 max-w-[62ch] text-sm leading-relaxed text-mute">
              Si vuelves a ingresar con Google, empezarás una cuenta nueva, sin tus planes ni tu historial. Si tienes preguntas, escríbenos desde el{" "}
              <Link href="/ayuda" className="link text-fog">
                Centro de ayuda
              </Link>
              .
            </p>
            <Link href="/" className="btn btn-ghost mt-8">
              Volver al inicio
            </Link>
          </div>
        </div>
      </main>
      <footer className="mx-auto w-full max-w-[1240px] px-5 pb-12 sm:px-8">
        <LegalFooter />
      </footer>
    </>
  );
}
