import fs from "fs";
import path from "path";
import { gerarDocumentoDocx } from "../src/lib/docx-generator";
import { CABECALHO_PADRAO, criarTurmaVazia } from "../src/lib/types";

async function main() {
  const turma = criarTurmaVazia();
  turma.duplas[0] = {
    aluno1: { ra: "1", nome: "A" },
    aluno2: { ra: "2", nome: "B" },
    data: "08/06/2026",
    eixo: "Eixo",
    atividade: "Ativ",
    comentariosAvaliacao: "Ok",
  };

  const buffer = await gerarDocumentoDocx({
    cabecalho: CABECALHO_PADRAO,
    turmas: [turma],
  });

  const out = path.join(process.cwd(), "output-fixed-pages.docx");
  fs.writeFileSync(out, buffer);

  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(buffer);
  const xml = await zip.file("word/document.xml")!.async("string");
  const sectPr = xml.match(/<w:sectPr[\s\S]*?<\/w:sectPr>/)?.[0] ?? "";

  console.log("Gerado:", out);
  console.log("Portrait:", !sectPr.includes("landscape"));
  console.log("OBJETIVOS tblW:", xml.match(/OBJETIVOS[\s\S]{0,2000}?tblW w:w="([^"]+)"/)?.[1] ?? "n/a");

  const tblWidths = [...xml.matchAll(/<w:tblW w:w="([^"]+)"/g)].map((m) => m[1]);
  console.log("Table widths:", [...new Set(tblWidths)]);
}

main();
