"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AppFooter } from "@/components/AppFooter";
import { AppIcon } from "@/components/AppIcon";
import { AuthGate } from "@/components/AuthGate";
import { SavedFieldInput } from "@/components/SavedFieldInput";
import { SavedTextArea } from "@/components/SavedTextArea";
import { type DocumentoRascunho, salvarRascunho } from "@/lib/draft-storage";
import {
  CABECALHO_PADRAO,
  criarDuplaVazia,
  criarTurmaVazia,
  formatarNomeArquivo,
  type CabecalhoRelatorio,
  type Dupla,
  type RelatorioPayload,
  type Turma,
} from "@/lib/types";

function DuplaForm({
  dupla,
  index,
  onChange,
  onRemove,
  canRemove,
}: {
  dupla: Dupla;
  index: number;
  onChange: (dupla: Dupla) => void;
  onRemove: () => void;
  canRemove: boolean;
}) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--primary-light)]/40 p-4 sm:p-5">
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <h4 className="font-semibold text-[var(--primary)]">Dupla {index + 1}</h4>
        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="text-sm text-red-500 transition hover:text-red-700"
          >
            Remover dupla
          </button>
        )}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <SavedFieldInput
          label="R.A — Aluno 1"
          fieldKey="dupla.ra"
          value={dupla.aluno1.ra}
          onChange={(ra) => onChange({ ...dupla, aluno1: { ...dupla.aluno1, ra } })}
        />
        <SavedFieldInput
          label="Nome — Aluno 1"
          fieldKey="dupla.nome"
          value={dupla.aluno1.nome}
          onChange={(nome) => onChange({ ...dupla, aluno1: { ...dupla.aluno1, nome } })}
        />
        <SavedFieldInput
          label="R.A — Aluno 2"
          fieldKey="dupla.ra"
          value={dupla.aluno2.ra}
          onChange={(ra) => onChange({ ...dupla, aluno2: { ...dupla.aluno2, ra } })}
        />
        <SavedFieldInput
          label="Nome — Aluno 2"
          fieldKey="dupla.nome"
          value={dupla.aluno2.nome}
          onChange={(nome) => onChange({ ...dupla, aluno2: { ...dupla.aluno2, nome } })}
        />
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-3">
        <SavedFieldInput
          label="Data"
          fieldKey="dupla.data"
          value={dupla.data}
          onChange={(data) => onChange({ ...dupla, data })}
        />
        <SavedFieldInput
          label="Eixo"
          fieldKey="dupla.eixo"
          value={dupla.eixo}
          onChange={(eixo) => onChange({ ...dupla, eixo })}
        />
        <SavedFieldInput
          label="Atividade"
          fieldKey="dupla.atividade"
          value={dupla.atividade}
          onChange={(atividade) => onChange({ ...dupla, atividade })}
        />
      </div>
      <div className="mt-3">
        <SavedTextArea
          label="Comentários / Avaliação (compartilhado pela dupla)"
          fieldKey="dupla.comentariosAvaliacao"
          value={dupla.comentariosAvaliacao}
          onChange={(comentariosAvaliacao) => onChange({ ...dupla, comentariosAvaliacao })}
        />
      </div>
    </div>
  );
}

function GeradorContent({ rascunhoInicial }: { rascunhoInicial: DocumentoRascunho | null }) {
  const turmasIniciais = rascunhoInicial?.turmas?.length ? rascunhoInicial.turmas : [criarTurmaVazia()];
  const [cabecalho, setCabecalho] = useState<CabecalhoRelatorio>(
    rascunhoInicial?.cabecalho ?? CABECALHO_PADRAO,
  );
  const [turmas, setTurmas] = useState<Turma[]>(turmasIniciais);
  const [turmaAtivaId, setTurmaAtivaId] = useState<string>(
    rascunhoInicial?.turmaAtivaId ?? turmasIniciais[0].id,
  );
  const [gerando, setGerando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [avisoRascunho, setAvisoRascunho] = useState<string | null>(null);
  const [ultimoSalvo, setUltimoSalvo] = useState<string | null>(null);
  const skipFirstSave = useRef(true);

  useEffect(() => {
    if (skipFirstSave.current) {
      skipFirstSave.current = false;
      return;
    }
    const timer = setTimeout(() => {
      const resultado = salvarRascunho({
        cabecalho,
        turmas,
        turmaAtivaId,
        atualizadoEm: new Date().toISOString(),
      });
      if (resultado.ok) {
        setUltimoSalvo(new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }));
        setAvisoRascunho(resultado.aviso ?? null);
      } else {
        setAvisoRascunho(resultado.aviso ?? "Erro ao salvar rascunho.");
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [cabecalho, turmas, turmaAtivaId]);

  const turmaAtiva = useMemo(
    () => turmas.find((t) => t.id === turmaAtivaId) ?? turmas[0],
    [turmas, turmaAtivaId],
  );

  function atualizarTurma(id: string, updater: (turma: Turma) => Turma) {
    setTurmas((prev) => prev.map((t) => (t.id === id ? updater(t) : t)));
  }

  function adicionarTurma() {
    const nova = criarTurmaVazia();
    setTurmas((prev) => [...prev, nova]);
    setTurmaAtivaId(nova.id);
  }

  async function gerarDocumento() {
    setErro(null);
    setGerando(true);
    try {
      const payload: RelatorioPayload = { cabecalho, turmas };
      const response = await fetch("/api/gerar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Falha ao gerar documento.");
      }

      const contentType = response.headers.get("Content-Type") ?? "";
      if (!contentType.includes("wordprocessingml")) {
        throw new Error("O servidor retornou um arquivo inválido. Recarregue a página e tente de novo.");
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = formatarNomeArquivo();
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro desconhecido.");
    } finally {
      setGerando(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-3 py-5 pb-28 sm:px-4 sm:py-8 sm:pb-8">
      <header className="mb-6 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)] sm:mb-8 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
          <AppIcon className="h-12 w-12 shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Gerador de Relatório Diário</h1>
            <p className="mt-1 text-sm text-slate-600 sm:text-base">
              Preencha os dados, salve textos frequentes e baixe o Word (.docx) formatado.
            </p>
            {ultimoSalvo && (
              <p className="mt-2 text-xs text-emerald-600">
                Rascunho salvo automaticamente às {ultimoSalvo} neste navegador.
              </p>
            )}
            {avisoRascunho && (
              <p className="mt-1 text-xs text-amber-600">{avisoRascunho}</p>
            )}
          </div>
        </div>
      </header>

      <section className="mb-5 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)] sm:mb-6 sm:p-6">
        <h2 className="mb-1 text-lg font-semibold text-slate-900">Dados do relatório</h2>
        <p className="mb-4 text-sm text-slate-500">Informações da página inicial do documento</p>
        <div className="grid gap-3 md:grid-cols-2">
          <SavedFieldInput
            label="Termo"
            fieldKey="cabecalho.termo"
            value={cabecalho.termo}
            onChange={(termo) => setCabecalho({ ...cabecalho, termo })}
          />
          <SavedFieldInput
            label="CNES"
            fieldKey="cabecalho.cnes"
            value={cabecalho.cnes}
            onChange={(cnes) => setCabecalho({ ...cabecalho, cnes })}
          />
          <SavedFieldInput
            label="Unidade de Saúde"
            fieldKey="cabecalho.unidade"
            value={cabecalho.unidade}
            onChange={(unidade) => setCabecalho({ ...cabecalho, unidade })}
            className="md:col-span-2"
          />
          <SavedFieldInput
            label="Preceptor"
            fieldKey="cabecalho.preceptor"
            value={cabecalho.preceptor}
            onChange={(preceptor) => setCabecalho({ ...cabecalho, preceptor })}
            className="md:col-span-2"
          />
          <SavedFieldInput
            label="Período"
            fieldKey="cabecalho.periodo"
            value={cabecalho.periodo}
            onChange={(periodo) => setCabecalho({ ...cabecalho, periodo })}
            className="md:col-span-2"
          />
          <SavedFieldInput
            label="Horário"
            fieldKey="cabecalho.horario"
            value={cabecalho.horario}
            onChange={(horario) => setCabecalho({ ...cabecalho, horario })}
            className="md:col-span-2"
          />
          <SavedFieldInput
            label="Duração"
            fieldKey="cabecalho.duracao"
            value={cabecalho.duracao}
            onChange={(duracao) => setCabecalho({ ...cabecalho, duracao })}
            className="md:col-span-2"
          />
        </div>
      </section>

      <section className="mb-5 rounded-2xl border border-[var(--border)] bg-[var(--card)] p-4 shadow-[var(--shadow-card)] sm:mb-6 sm:p-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Turmas / tabelas</h2>
            <p className="text-sm text-slate-500">Uma tabela por turma no documento final</p>
          </div>
          <button
            type="button"
            onClick={adicionarTurma}
            className="w-full rounded-xl border border-[var(--border)] bg-white px-4 py-2.5 text-sm font-medium text-[var(--primary)] transition hover:bg-[var(--primary-light)] sm:w-auto"
          >
            + Nova turma
          </button>
        </div>

        <div className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-2">
          {turmas.map((turma, index) => (
            <button
              key={turma.id}
              type="button"
              onClick={() => setTurmaAtivaId(turma.id)}
              className={`shrink-0 rounded-full px-3 py-2 text-xs font-medium transition sm:px-4 sm:py-1.5 sm:text-sm ${
                turma.id === turmaAtivaId
                  ? "bg-[var(--primary)] text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 hover:bg-[var(--primary-light)] hover:text-[var(--primary)]"
              }`}
            >
              Turma {index + 1} · {turma.duplas.length} dupla{turma.duplas.length > 1 ? "s" : ""}
              {turma.registros.length > 0 ? ` · ${turma.registros.length} foto${turma.registros.length > 1 ? "s" : ""}` : ""}
            </button>
          ))}
        </div>

        {turmaAtiva && (
          <div className="space-y-4">
            {turmaAtiva.duplas.map((dupla, index) => (
              <DuplaForm
                key={index}
                dupla={dupla}
                index={index}
                canRemove={turmaAtiva.duplas.length > 1}
                onChange={(updated) =>
                  atualizarTurma(turmaAtiva.id, (t) => ({
                    ...t,
                    duplas: t.duplas.map((d, i) => (i === index ? updated : d)),
                  }))
                }
                onRemove={() =>
                  atualizarTurma(turmaAtiva.id, (t) => ({
                    ...t,
                    duplas: t.duplas.filter((_, i) => i !== index),
                  }))
                }
              />
            ))}

            <button
              type="button"
              onClick={() =>
                atualizarTurma(turmaAtiva.id, (t) => ({
                  ...t,
                  duplas: [...t.duplas, criarDuplaVazia()],
                }))
              }
              className="w-full rounded-xl border-2 border-dashed border-[var(--border)] py-3.5 text-sm font-medium text-[var(--primary)] transition hover:border-[var(--primary)] hover:bg-[var(--primary-light)]/50"
            >
              + Adicionar nova dupla
            </button>

            <div
              key={`registros-${turmaAtiva.id}`}
              className="rounded-xl border border-[var(--border)] bg-white p-4 sm:p-5"
            >
              <h4 className="mb-1 font-semibold text-slate-800">
                Registros (imagens) — Turma{" "}
                {turmas.findIndex((t) => t.id === turmaAtiva.id) + 1}
              </h4>
              <p className="mb-3 text-sm text-slate-500">
                Cada turma tem seus próprios registros. Use PNG ou JPEG (WebP não abre no Word).
              </p>
              <input
                type="file"
                accept="image/png,image/jpeg,image/jpg,image/gif"
                multiple
                className="block w-full text-sm text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-[var(--primary-light)] file:px-3 file:py-2 file:text-xs file:font-medium file:text-[var(--primary)] hover:file:bg-[var(--primary)] hover:file:text-white sm:file:mr-3 sm:file:px-4 sm:file:text-sm"
                onChange={async (e) => {
                  const files = Array.from(e.target.files ?? []);
                  if (!files.length) return;

                  const novas = await Promise.all(
                    files.map(async (file) => {
                      const dataBase64 = await new Promise<string>((resolve, reject) => {
                        const reader = new FileReader();
                        reader.onload = () => {
                          const result = reader.result as string;
                          resolve(result.split(",")[1] ?? "");
                        };
                        reader.onerror = reject;
                        reader.readAsDataURL(file);
                      });
                      return {
                        id: crypto.randomUUID(),
                        nome: file.name,
                        mimeType: file.type || "image/jpeg",
                        dataBase64,
                      };
                    }),
                  );

                  atualizarTurma(turmaAtiva.id, (t) => ({
                    ...t,
                    registros: [...t.registros, ...novas],
                  }));
                  e.target.value = "";
                }}
              />

              {turmaAtiva.registros.length > 0 && (
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {turmaAtiva.registros.map((img) => (
                    <div
                      key={img.id}
                      className="relative overflow-hidden rounded-xl border border-[var(--border)]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={`data:${img.mimeType};base64,${img.dataBase64}`}
                        alt={img.nome}
                        className="h-28 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          atualizarTurma(turmaAtiva.id, (t) => ({
                            ...t,
                            registros: t.registros.filter((r) => r.id !== img.id),
                          }))
                        }
                        className="absolute right-1.5 top-1.5 rounded-lg bg-black/55 px-2 py-0.5 text-xs text-white hover:bg-black/75"
                      >
                        Remover
                      </button>
                      <p className="truncate px-2 py-1.5 text-xs text-slate-500">{img.nome}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <SavedTextArea
              label="Comentários adicionais / recomendações ao grupo"
              fieldKey="turma.comentariosAdicionais"
              value={turmaAtiva.comentariosAdicionais}
              onChange={(comentariosAdicionais) =>
                atualizarTurma(turmaAtiva.id, (t) => ({ ...t, comentariosAdicionais }))
              }
            />
          </div>
        )}
      </section>

      {erro && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {erro}
        </div>
      )}

      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-[var(--border)] bg-[var(--card)]/95 p-3 backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:p-0">
        <button
          type="button"
          disabled={gerando}
          onClick={gerarDocumento}
          className="w-full rounded-xl bg-[var(--primary)] px-4 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-[var(--primary-hover)] disabled:opacity-60"
        >
          {gerando ? "Gerando documento..." : "Gerar e baixar Word (.docx)"}
        </button>
      </div>

      <div className="mt-6 sm:mt-8">
        <AppFooter />
      </div>
    </main>
  );
}

export default function HomePage() {
  return (
    <AuthGate>
      {(rascunhoInicial) => <GeradorContent rascunhoInicial={rascunhoInicial} />}
    </AuthGate>
  );
}
