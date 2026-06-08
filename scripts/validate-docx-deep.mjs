import fs from "fs";
import JSZip from "jszip";

const files = process.argv.slice(2);
if (!files.length) files.push("templates/doc.base.docx", "output-teste.docx", "output-teste-imagens.docx");

for (const file of files) {
  if (!fs.existsSync(file)) {
    console.log(`\n=== ${file} (nao encontrado) ===`);
    continue;
  }
  const buf = fs.readFileSync(file);
  const zip = await JSZip.loadAsync(buf);
  const xml = await zip.file("word/document.xml").async("string");

  const paraIds = [...xml.matchAll(/w14:paraId="([^"]+)"/g)].map((m) => m[1]);
  const dup = paraIds.filter((id, i) => paraIds.indexOf(id) !== i);

  console.log(`\n=== ${file} ===`);
  console.log("size:", buf.length, "zip:", buf[0] === 0x50 && buf[1] === 0x4b);
  console.log("paraId duplicates:", [...new Set(dup)]);
  console.log("tblpPr:", (xml.match(/tblpPr/g) || []).length);
  console.log("tblLayout fixed:", (xml.match(/tblLayout w:type="fixed"/g) || []).length);
  console.log("files in zip:", Object.keys(zip.files).filter((f) => !f.endsWith("/")).length);

  const ct = await zip.file("[Content_Types].xml").async("string");
  const defaults = [...ct.matchAll(/Default ContentType="([^"]+)" Extension="([^"]+)"/g)];
  const extCounts = {};
  for (const [, , ext] of defaults) extCounts[ext] = (extCounts[ext] || 0) + 1;
  const dupExt = Object.entries(extCounts).filter(([, n]) => n > 1);
  console.log("duplicate content type extensions:", dupExt);
}
