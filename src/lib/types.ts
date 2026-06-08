export interface ImagemRegistro {
  id: string;
  nome: string;
  mimeType: string;
  dataBase64: string;
}

export interface CabecalhoRelatorio {
  termo: string;
  unidade: string;
  cnes: string;
  preceptor: string;
  periodo: string;
  horario: string;
  duracao: string;
}

export interface Aluno {
  ra: string;
  nome: string;
}

export interface Dupla {
  aluno1: Aluno;
  aluno2: Aluno;
  data: string;
  eixo: string;
  atividade: string;
  comentariosAvaliacao: string;
}

export interface Turma {
  id: string;
  duplas: Dupla[];
  registros: ImagemRegistro[];
  comentariosAdicionais: string;
}

export interface RelatorioPayload {
  cabecalho: CabecalhoRelatorio;
  turmas: Turma[];
}

export const CABECALHO_PADRAO: CabecalhoRelatorio = {
  termo: "TERMO 1",
  unidade: "USAFA Jardim Conceiçãozinha",
  cnes: "7610246",
  preceptor: "VANDERLÉIA MARIA DA CONCEIÇÃO PRUDENCIO",
  periodo: "Manhã",
  horario: "8:00 as 12:00hs",
  duracao: "4 horas",
};

export function criarDuplaVazia(): Dupla {
  return {
    aluno1: { ra: "", nome: "" },
    aluno2: { ra: "", nome: "" },
    data: "",
    eixo: "",
    atividade: "",
    comentariosAvaliacao: "",
  };
}

export function criarTurmaVazia(id?: string): Turma {
  return {
    id: id ?? crypto.randomUUID(),
    duplas: [criarDuplaVazia()],
    registros: [],
    comentariosAdicionais: "",
  };
}

export function formatarNomeArquivo(data = new Date()): string {
  const dd = String(data.getDate()).padStart(2, "0");
  const mm = String(data.getMonth() + 1).padStart(2, "0");
  const yyyy = data.getFullYear();
  return `Relatório Diário — ${dd}/${mm}/${yyyy}.docx`;
}

export const MIME_IMAGEM_PERMITIDOS = ["image/png", "image/jpeg", "image/jpg", "image/gif"] as const;
