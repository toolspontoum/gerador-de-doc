import fs from "fs";
import path from "path";
import { gerarDocumentoDocx } from "../src/lib/docx-generator";
import { CABECALHO_PADRAO, criarTurmaVazia } from "../src/lib/types";

const png1x1 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

// JPEG mínimo válido (1x1)
const jpeg1x1Base64 =
  "/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFwABAQEBAAAAAAAAAAAAAAAAAAUGB//EABQBAQAAAAAAAAAAAAAAAAAAAAD/2gAMAwEAAhADEAAAAFgf/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAEFAn//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/AX//xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/AX//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAYJAn//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/IX//2Q==";

async function main() {
  const turma1 = criarTurmaVazia();
  turma1.duplas[0] = {
    aluno1: { ra: "111", nome: "A" },
    aluno2: { ra: "222", nome: "B" },
    data: "08/06/2026",
    eixo: "Eixo",
    atividade: "Atividade",
    comentariosAvaliacao: "Ok",
  };
  turma1.comentariosAdicionais = "Recomendações turma 1";
  turma1.registros = [
    { id: "1", nome: "foto.png", mimeType: "image/png", dataBase64: png1x1 },
    { id: "2", nome: "foto.jpg", mimeType: "image/jpeg", dataBase64: jpeg1x1Base64 },
  ];

  const turma2 = criarTurmaVazia();
  turma2.comentariosAdicionais = "Recomendações turma 2";
  turma2.registros = [
    { id: "3", nome: "foto2.png", mimeType: "image/png", dataBase64: png1x1 },
  ];

  const buffer = await gerarDocumentoDocx({
    cabecalho: CABECALHO_PADRAO,
    turmas: [turma1, turma2],
  });

  const out = path.join(process.cwd(), "output-teste-imagens.docx");
  fs.writeFileSync(out, buffer);

  const JSZip = (await import("jszip")).default;
  const zip = await JSZip.loadAsync(buffer);
  const rels = await zip.file("word/_rels/document.xml.rels")!.async("string");
  const ct = await zip.file("[Content_Types].xml")!.async("string");
  const media = Object.keys(zip.files).filter((f) => f.startsWith("word/media/registro_"));

  console.log("Arquivo:", out);
  console.log("Imagens únicas:", media);
  console.log("JPEG content type:", ct.includes("image/jpeg"));
  console.log("Relacionamentos imagem:", (rels.match(/relationships\/image/g) || []).length);
  console.log("Sem borda inválida:", !(await zip.file("word/document.xml")!.async("string")).includes("srgbClr"));
}

main().catch(console.error);
