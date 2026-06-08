import fs from "fs";
import path from "path";
import { gerarDocumentoDocx } from "../src/lib/docx-generator";
import { CABECALHO_PADRAO, criarTurmaVazia } from "../src/lib/types";

async function main() {
  const turma = criarTurmaVazia();
  turma.duplas[0] = {
    aluno1: { ra: "111.11.1111", nome: "Aluno Teste A" },
    aluno2: { ra: "222.22.2222", nome: "Aluno Teste B" },
    data: "08/06/2026 Semana Integradora",
    eixo: "PROCESSO DE TRABALHO EM SAÚDE",
    atividade: "Atividade de teste gerada automaticamente.",
    comentariosAvaliacao: "Comentário de avaliação de teste.",
  };
  turma.comentariosAdicionais = "Recomendações adicionais de teste.";

  const buffer = await gerarDocumentoDocx({
    cabecalho: CABECALHO_PADRAO,
    turmas: [turma],
  });

  const out = path.join(process.cwd(), "output-teste.docx");
  fs.writeFileSync(out, buffer);
  console.log("Gerado:", out, buffer.length, "bytes");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
