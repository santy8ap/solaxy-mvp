/** La W de la referencia, trazada como vector para que conserve nitidez en cualquier pantalla. */
export function WattsMark({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 344 240"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
      className={`text-[var(--watts-brand-green,#09ce00)] ${className}`}
    >
      <path d="M0 0h65l66 177 39-114-18-43L137 0h66l68 181L326 0h18l-82 238h-23L180 88l-49 150h-24L26 25Z" />
    </svg>
  );
}

/** Identidad de la portada: el nombre funciona como una sola imagen accesible. */
export function WattsBrand({ className = "", large = false, compact = false }: { className?: string; large?: boolean; compact?: boolean }) {
  return (
    <span
      role="img"
      aria-label="WattsMiner Green Energy"
      className={`watts-brand inline-flex shrink-0 items-start text-ink ${className}`}
    >
      <WattsMark className={large ? "mt-0.5 h-16 w-[5.75rem] sm:h-24 sm:w-[8.6rem]" : compact ? "mt-0.5 h-8 w-[2.85rem]" : "mt-0.5 h-8 w-[2.85rem] sm:h-10 sm:w-[3.6rem]"} />
      <span aria-hidden="true" className="-ml-0.5 flex flex-col items-end">
        <span
          className={large
            ? "text-[2.6rem] font-medium leading-none tracking-[-0.065em] sm:text-[4rem]"
            : compact ? "text-[1.4rem] font-medium leading-none tracking-[-0.065em]" : "text-[1.4rem] font-medium leading-none tracking-[-0.065em] sm:text-[1.8rem]"}
        >
          attsMiner
        </span>
        <span
          className={`mt-1 font-medium leading-none tracking-[-0.035em] text-[var(--watts-brand-green,#09ce00)] ${large ? "text-base sm:text-2xl" : compact ? "text-[0.65rem]" : "text-[0.65rem] sm:text-[0.8rem]"}`}
        >
          Green Energy
        </span>
      </span>
    </span>
  );
}
