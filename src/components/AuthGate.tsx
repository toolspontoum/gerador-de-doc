"use client";

import { useEffect, useState } from "react";
import { AppFooter } from "@/components/AppFooter";
import { AppIcon } from "@/components/AppIcon";
import { DocumentStartScreen } from "@/components/DocumentStartScreen";
import { checkSession, login, logout } from "@/lib/auth";
import {
  carregarRascunho,
  hasRascunho,
  limparRascunho,
  type DocumentoRascunho,
} from "@/lib/draft-storage";

type Fase = "login" | "escolha" | "app";

export function AuthGate({
  children,
}: {
  children: (rascunhoInicial: DocumentoRascunho | null) => React.ReactNode;
}) {
  const [fase, setFase] = useState<Fase>("login");
  const [checked, setChecked] = useState(false);
  const [password, setPassword] = useState("");
  const [erro, setErro] = useState("");
  const [entrando, setEntrando] = useState(false);
  const [rascunhoInicial, setRascunhoInicial] = useState<DocumentoRascunho | null>(null);

  useEffect(() => {
    let cancelled = false;

    checkSession()
      .then((authed) => {
        if (cancelled) return;
        if (authed) {
          setFase(hasRascunho() ? "escolha" : "app");
        }
      })
      .catch(() => {
        // Servidor/cache instável — exibe login em vez de travar no loading.
      })
      .finally(() => {
        if (!cancelled) setChecked(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setEntrando(true);
    setErro("");

    const resultado = await login(password);
    setEntrando(false);

    if (resultado.ok) {
      setPassword("");
      setFase(hasRascunho() ? "escolha" : "app");
      return;
    }

    setErro(resultado.error ?? "Senha incorreta.");
  }

  function handleContinue() {
    setRascunhoInicial(carregarRascunho());
    setFase("app");
  }

  function handleNew() {
    limparRascunho();
    setRascunhoInicial(null);
    setFase("app");
  }

  if (!checked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#eef3f8]">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#1e5a8a] border-t-transparent" />
      </div>
    );
  }

  if (fase === "login") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--background)] px-4 py-8">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--card)] p-6 shadow-[var(--shadow-card)] sm:p-8">
          <div className="mb-6 text-center">
            <AppIcon className="mx-auto mb-4 h-14 w-14" />
            <h1 className="text-xl font-bold text-slate-900">Gerador de Relatório Diário</h1>
            <p className="mt-2 text-sm text-slate-500">Digite a senha para continuar</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Senha"
              className="w-full rounded-xl border border-slate-200 px-4 py-3 text-base outline-none transition focus:border-[var(--primary)] focus:ring-2 focus:ring-[var(--primary-ring)]"
              autoFocus
            />
            {erro && <p className="text-sm text-red-600">{erro}</p>}
            <button
              type="submit"
              disabled={entrando}
              className="w-full rounded-xl bg-[var(--primary)] py-3 text-sm font-semibold text-white transition hover:bg-[var(--primary-hover)] disabled:opacity-60"
            >
              {entrando ? "Entrando..." : "Entrar"}
            </button>
          </form>
        </div>
        <AppFooter />
      </div>
    );
  }

  if (fase === "escolha") {
    return <DocumentStartScreen onContinue={handleContinue} onNew={handleNew} />;
  }

  return <>{children(rascunhoInicial)}</>;
}

export async function sairDaSessao() {
  await logout();
  window.location.reload();
}
