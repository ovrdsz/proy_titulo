"use client";

import { IconoSol, IconoLuna } from "../iconos";

export function BotonTema() {
  function toggle() {
    const esOscuro = document.documentElement.classList.toggle("dark");
    localStorage.setItem("tema", esOscuro ? "dark" : "light");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Cambiar tema"
      title="Cambiar tema"
      className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-ink-200/70 bg-surface text-ink-500 transition duration-150 hover:bg-ink-50 active:scale-95"
    >
      <IconoSol className="h-4 w-4 dark:hidden" />
      <IconoLuna className="hidden h-4 w-4 dark:block" />
    </button>
  );
}
