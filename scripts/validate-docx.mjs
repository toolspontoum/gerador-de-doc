import fs from "fs";
import JSZip from "jszip";

async function validate(file) {
  const buf = fs.readFileSync(file);
  console.log(`\n=== ${file} (${buf.length} bytes) ===`);
  console.log("ZIP signature:", buf[0] === 0x50 && buf[1] === 0x4b);

  const zip = await JSZip.loadAsync(buf);
  const xml = await zip.file("word/document.xml")?.async("string");
  if (!xml) {
    console.log("ERRO: word/document.xml ausente");
    return false;
  }

  const ct = await zip.file("[Content_Types].xml")?.async("string");
  const rels = await zip.file("word/_rels/document.xml.rels")?.async("string");

  const counts = (tag) => ({
    open: (xml.match(new RegExp(`<${tag}[\\s>]`, "g")) || []).length,
    close: (xml.match(new RegExp(`</${tag}>`, "g")) || []).length,
  });

  for (const tag of ["w:p", "w:tbl", "w:tr", "w:tc", "w:r"]) {
    const c = counts(tag);
    console.log(`${tag}: open=${c.open} close=${c.close}`, c.open === c.close ? "OK" : "MISMATCH");
  }

  const badAmp = xml.match(/&(?!amp;|lt;|gt;|quot;|apos;|#)/);
  console.log("Ampersand inválido:", badAmp ? badAmp[0] : "nenhum");

  const embeds = [...xml.matchAll(/r:embed="(rId\d+)"/g)].map((m) => m[1]);
  const relIds = [...(rels || "").matchAll(/Id="(rId\d+)"/g)].map((m) => m[1]);
  const missing = embeds.filter((id) => !relIds.includes(id));
  console.log("Imagens embed:", embeds.length, "missing rels:", missing);

  const media = Object.keys(zip.files).filter((f) => f.startsWith("word/media/"));
  console.log("Media files:", media.length);

  console.log("Content types document:", ct?.includes("wordprocessingml.document.main+xml"));
  console.log("Document tag:", xml.match(/<w:document[^>]*>/)?.[0]?.slice(0, 200));

  return missing.length === 0;
}

const files = process.argv.slice(2);
if (!files.length) {
  files.push("templates/doc.base.docx", "output-teste.docx", "output-teste-imagens.docx");
}

for (const file of files) {
  if (!fs.existsSync(file)) {
    console.log(`\n=== ${file} (não encontrado) ===`);
    continue;
  }
  await validate(file);
}
