import fs from "fs";
import JSZip from "jszip";

const buf = fs.readFileSync("c:/dev-pessoal/gerador-de-doc/output-teste.docx");
const zip = await JSZip.loadAsync(buf);
const xml = await zip.file("word/document.xml").async("string");

const checks = [
  ["332.61.7629", false, "exemplo removido"],
  ["Lorim Ipsum", false, "exemplo removido"],
  ["[varaivel.cpf]", false, "placeholders removidos"],
  ["111.11.1111", true, "RA teste presente"],
  ["Aluno Teste A", true, "nome teste presente"],
  ["Recomendações adicionais", true, "recomendações presentes"],
  ["RELATÓRIO DIÁRIO", true, "cabeçalho fixo presente"],
];

for (const [text, shouldExist, label] of checks) {
  const exists = xml.includes(text);
  const ok = exists === shouldExist;
  console.log(ok ? "OK" : "FAIL", label, `- "${text}":`, exists ? "encontrado" : "ausente");
}
