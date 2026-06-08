"use client";

import { AppFooter } from "@/components/AppFooter";
import { AppIcon } from "@/components/AppIcon";
import { resumoRascunho } from "@/lib/draft-storage";

export function DocumentStartScreen({
  onContinue,
  onNew,
}: {
  onContinue: () => void;
  onNew: () => void;
}) {
  const resumo = resumoRascunho();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-card)] sm:p-8">
        <div className="mb-6 text-center">
          <AppIcon className="mx-auto mb-4 h-14 w-14" />
          <h1 className="text-xl font-bold text-slate-900">O que deseja fazer?</h1>
          <p className="mt-2 text-sm text-slate-500">
            Seus rascunhos ficam salvos neste navegador (sem banco de dados).
          </p>
        </div>

        <div className="space-y-3">
          {resumo && (
            <button
              type="button"
              onClick={onContinue}
              className="w-full rounded-xl border border-[var(--primary)] bg-[var(--primary-light)] px-4 py-4 text-left transition hover:bg-[var(--primary)] hover:text-white"
            >
              <span className="block font-semibold">Continuar editando</span>
              <span className="mt-1 block text-sm opacity-80">{resumo}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onNew}
            className="w-full rounded-xl bg-[var(--primary)] px-4 py-3.5 text-sm font-semibold text-white transition hover:bg-[var(--primary-hover)]"
          >
            {resumo ? "Criar novo documento" : "Começar novo documento"}
          </button>
        </div>

        {resumo && (
          <p className="mt-4 text-center text-xs text-slate-400">
            &quot;Novo documento&quot; apaga o rascunho salvo neste navegador.
          </p>
        )}
      </div>
      <AppFooter />
    </div>
  );
}
