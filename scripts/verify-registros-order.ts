import fs from "fs";
import path from "path";
import { gerarDocumentoDocx } from "../src/lib/docx-generator";
import { CABECALHO_PADRAO, criarTurmaVazia } from "../src/lib/types";

async function main() {
  const turma1 = criarTurmaVazia();
  turma1.duplas[0] = {
    aluno1: { ra: "111", nome: "A" },
    aluno2: { ra: "222", nome: "B" },
    data: "08/06/2026",
    eixo: "Eixo teste",
    atividade: "Atividade",
    comentariosAvaliacao: "Ok",
  };
  turma1.comentariosAdicionais = "Recomendações turma 1";

  const png1x1 =
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  turma1.registros = [
    {
      id: "1",
      nome: "foto1.png",
      mimeType: "image/png",
      dataBase64: png1x1,
    },
  ];

  const turma2 = criarTurmaVazia();
  turma2.comentariosAdicionais = "Recomendações turma 2";

  const buffer = await gerarDocumentoDocx({
    cabecalho: CABECALHO_PADRAO,
    turmas: [turma1, turma2],
  });

  const out = path.join(process.cwd(), "output-teste.docx");
  fs.writeFileSync(out, buffer);

  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(buffer);
  const xml = await zip.file("word/document.xml")!.async("string");

  const idxReg = xml.indexOf("Registros");
  const idxCom = xml.indexOf("Recomendações turma 1");
  const idxCom2 = xml.indexOf("Recomendações turma 2");
  const idxReg2 = xml.lastIndexOf("Registros");

  console.log("Registros before comentarios T1:", idxReg >= 0 && idxReg < idxCom);
  console.log("T2 sem registros (no Registros near T2):", idxReg2 < idxCom2 || idxReg2 === idxReg);
  console.log("Gerado:", out);
}

main().catch(console.error);
