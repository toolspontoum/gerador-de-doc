import fs from "fs";
import JSZip from "jszip";

const zip = await JSZip.loadAsync(fs.readFileSync("templates/doc.base.docx"));
const xml = await zip.file("word/document.xml").async("string");
const getText = (b) =>
  [...b.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");

const tbl = [...xml.matchAll(/<w:tbl>([\s\S]*?)<\/w:tbl>/g)].find((t) =>
  getText(t[0]).startsWith("OBJETIVOS"),
);
const rows = [...tbl[0].matchAll(/<w:tr[\s\S]*?<\/w:tr>/g)];
rows.forEach((r, i) => console.log("row", i, getText(r[0]).slice(0, 100)));

const tbl2 = [...xml.matchAll(/<w:tbl>([\s\S]*?)<\/w:tbl>/g)].find((t) =>
  getText(t[0]).includes("EIXO") && getText(t[0]).includes("SAÚDE INDIVIDUAL"),
);
const rows2 = [...tbl2[0].matchAll(/<w:tr[\s\S]*?<\/w:tr>/g)];
console.log("\nEIXO table rows:", rows2.length);
rows2.slice(0, 5).forEach((r, i) => console.log("row", i, getText(r[0]).slice(0, 100)));
