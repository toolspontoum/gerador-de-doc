import type { CabecalhoRelatorio, Turma } from "./types";

const DRAFT_KEY = "gerador-doc-rascunho";

export interface DocumentoRascunho {
  cabecalho: CabecalhoRelatorio;
  turmas: Turma[];
  turmaAtivaId: string;
  atualizadoEm: string;
}

export function hasRascunho(): boolean {
  if (typeof window === "undefined") return false;
  return Boolean(localStorage.getItem(DRAFT_KEY));
}

export function carregarRascunho(): DocumentoRascunho | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DocumentoRascunho;
  } catch {
    return null;
  }
}

export function salvarRascunho(rascunho: DocumentoRascunho): { ok: boolean; aviso?: string } {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify(rascunho));
    return { ok: true };
  } catch {
    try {
      const semImagens: DocumentoRascunho = {
        ...rascunho,
        turmas: rascunho.turmas.map((t) => ({ ...t, imagens: [] })),
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(semImagens));
      return {
        ok: true,
        aviso: "Textos salvos; imagens não couberam no navegador — anexe de novo ao continuar.",
      };
    } catch {
      return { ok: false, aviso: "Não foi possível salvar o rascunho (limite do navegador)." };
    }
  }
}

export function limparRascunho(): void {
  localStorage.removeItem(DRAFT_KEY);
}

export function resumoRascunho(): string | null {
  const rascunho = carregarRascunho();
  if (!rascunho) return null;
  const data = new Date(rascunho.atualizadoEm);
  const quando = data.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `${rascunho.turmas.length} turma(s) · salvo em ${quando}`;
}
