import { WattsBrand, WattsMark } from "@/components/landing/watts-brand";

/** Símbolo común a la portada, el ingreso y el panel. */
export function LogoMark({ size = 26, className = "" }: { size?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center ${className}`} style={{ width: size, height: size }}>
      <WattsMark className="h-full w-full" />
    </span>
  );
}

/** La variante compacta conserva el nombre completo y cabe en la barra lateral. */
export function Logo({ className = "", size = "compact" }: { className?: string; size?: "compact" | "header" }) {
  return <WattsBrand className={className} compact={size === "compact"} />;
}
