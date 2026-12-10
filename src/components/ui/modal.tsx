"use client";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface OpenModal {
  box: HTMLDivElement;
  layer: HTMLDivElement;
  previous: HTMLElement | null;
  close(): void;
}

const stack: OpenModal[] = [];
let previousOverflow = "";

function focusable(box: HTMLElement) {
  return [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (element) => element.tabIndex >= 0 && element.getClientRects().length > 0 && getComputedStyle(element).visibility !== "hidden",
  );
}

function focusFirst(modal: OpenModal) {
  (focusable(modal.box)[0] ?? modal.box).focus();
}

function syncLayers() {
  stack.forEach((modal, index) => {
    const active = index === stack.length - 1;
    modal.layer.style.zIndex = String(60 + index);
    modal.layer.inert = !active;
    if (active) modal.layer.removeAttribute("aria-hidden");
    else modal.layer.setAttribute("aria-hidden", "true");
    modal.box.setAttribute("aria-modal", String(active));
  });
}

// Una sola escucha: Escape y Tab pertenecen únicamente al diálogo superior.
function onModalKeyDown(event: KeyboardEvent) {
  const modal = stack.at(-1);
  if (!modal || event.defaultPrevented) return;
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopImmediatePropagation();
    modal.close();
    return;
  }
  if (event.key !== "Tab") return;
  const items = focusable(modal.box);
  const first = items[0];
  const last = items.at(-1);
  const outside = !modal.box.contains(document.activeElement);
  if (!first || outside || document.activeElement === modal.box) {
    event.preventDefault();
    (event.shiftKey ? last ?? modal.box : first ?? modal.box).focus();
  } else if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function onModalFocus(event: FocusEvent) {
  const modal = stack.at(-1);
  if (modal && event.target instanceof Node && !modal.box.contains(event.target)) focusFirst(modal);
}

function registerModal(modal: OpenModal) {
  if (!stack.length) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onModalKeyDown);
    document.addEventListener("focusin", onModalFocus);
  }
  stack.push(modal);
  modal.layer.inert = false;
  modal.layer.removeAttribute("aria-hidden");
  // Mover el foco antes de ocultar el diálogo anterior a las ayudas técnicas.
  focusFirst(modal);
  syncLayers();

  return () => {
    const wasTop = stack.at(-1) === modal;
    const index = stack.indexOf(modal);
    if (index < 0) return;
    stack.splice(index, 1);
    // Si se desmonta un diálogo inferior, conservar el destino de foco original.
    for (const other of stack) {
      if (other.previous && modal.box.contains(other.previous)) other.previous = modal.previous;
    }
    syncLayers();
    if (!stack.length) {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onModalKeyDown);
      document.removeEventListener("focusin", onModalFocus);
    }
    if (wasTop) {
      const top = stack.at(-1);
      if (modal.previous?.isConnected && (!top || top.box.contains(modal.previous))) modal.previous.focus();
      else if (top) focusFirst(top);
    }
  };
}

/**
 * Diálogo modal. En celular sube desde abajo y ocupa el ancho; en escritorio va centrado.
 * Atrapa el foco, se cierra con Escape y devuelve el foco a donde estaba.
 */
export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose(): void; title: string; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return;
    const box = ref.current;
    const layer = layerRef.current;
    if (!box || !layer) return;
    return registerModal({ box, layer, previous: document.activeElement as HTMLElement | null, close: () => onCloseRef.current() });
  }, [open]);

  if (!open) return null;
  return (
    <div ref={layerRef} className="fixed inset-0 z-[60] flex items-end justify-center bg-scrim/80 sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && stack.at(-1)?.box === ref.current && onClose()}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className={`sheet max-h-[92dvh] w-full overflow-y-auto p-6 sm:p-8 ${wide ? "sm:max-w-[600px]" : "sm:max-w-[460px]"}`}>
        <div className="mb-6 flex items-start justify-between gap-4">
          <h2 className="display text-[2rem]">{title}</h2>
          <button type="button" onClick={onClose} className="-mr-2 -mt-1 p-2 text-mute hover:text-ink" aria-label="Cerrar">
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
