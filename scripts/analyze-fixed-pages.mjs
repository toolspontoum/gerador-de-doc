import fs from "fs";
import JSZip from "jszip";

const zip = await JSZip.loadAsync(fs.readFileSync("templates/doc.base.docx"));
const xml = await zip.file("word/document.xml").async("string");
const getText = (b) =>
  [...b.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("").replace(/\s+/g, " ").trim();

const body = xml.match(/<w:body>([\s\S]*)<\/w:body>/)[1];
const re = /<w:p[\s\S]*?<\/w:p>|<w:tbl>[\s\S]*?<\/w:tbl>|<w:sectPr[\s\S]*?<\/w:sectPr>/g;
const blocks = [...body.matchAll(re)].map((m) => m[0]);

const exampleIdx = blocks.findIndex(
  (b) => b.startsWith("<w:tbl") && getText(b).includes("332.61.7629"),
);

let tblCount = 0;
blocks.slice(0, exampleIdx).forEach((b, i) => {
  if (b.startsWith("<w:tbl")) {
    tblCount++;
    const tblW = b.match(/tblW w:w="([^"]+)"/)?.[1];
    console.log(`TBL#${tblCount} block${i} w=${tblW}:`, getText(b).slice(0, 80));
  }
});
