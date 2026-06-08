import type { CabecalhoRelatorio } from "./types";

const STORAGE_KEY = "gerador-doc-saved-fields";

export type SavedFieldKey =
  | `cabecalho.${keyof CabecalhoRelatorio}`
  | "dupla.ra"
  | "dupla.nome"
  | "dupla.data"
  | "dupla.eixo"
  | "dupla.atividade"
  | "dupla.comentariosAvaliacao"
  | "turma.comentariosAdicionais";

export type SavedFieldsStore = Partial<Record<SavedFieldKey, string[]>>;

function readStore(): SavedFieldsStore {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as SavedFieldsStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: SavedFieldsStore): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
}

export function getSavedValues(key: SavedFieldKey): string[] {
  return readStore()[key] ?? [];
}

export function saveFieldValue(key: SavedFieldKey, value: string): string[] {
  const trimmed = value.trim();
  if (!trimmed) return getSavedValues(key);

  const store = readStore();
  const current = store[key] ?? [];
  const next = [trimmed, ...current.filter((v) => v !== trimmed)].slice(0, 30);
  store[key] = next;
  writeStore(store);
  return next;
}

export function getAllSavedFields(): SavedFieldsStore {
  return readStore();
}
