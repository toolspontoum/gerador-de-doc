import fs from "fs";
import JSZip from "jszip";

async function main() {
  const zip = await JSZip.loadAsync(fs.readFileSync("templates/doc.base.docx"));
  const xml = await zip.file("word/document.xml")!.async("string");
  const getText = (b: string) =>
    [...b.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");

  const tbl = [...xml.matchAll(/<w:tbl>([\s\S]*?)<\/w:tbl>/g)].find((t) =>
    getText(t[0]).includes("[varaivel"),
  )![0];

  const grid = [...tbl.matchAll(/<w:gridCol w:w="([^"]+)"/g)].map((m) => m[1]);
  console.log("gridCol widths:", grid);

  const tblPr = tbl.match(/<w:tblPr>[\s\S]*?<\/w:tblPr>/)?.[0] ?? "";
  console.log("tblW:", tblPr.match(/tblW w:w="([^"]+)"/)?.[1]);

  const row0 = [...tbl.matchAll(/<w:tr[\s\S]*?<\/w:tr>/g)][0][0];
  [...row0.matchAll(/<w:tc[\s\S]*?<\/w:tc>/g)].forEach((c, i) => {
    const tcW = c[0].match(/<w:tcW w:w="([^"]+)"/)?.[1];
    const tcPr = c[0].match(/<w:tcPr>([\s\S]*?)<\/w:tcPr>/)?.[1] ?? "(empty)";
    console.log(`cell ${i}`, getText(c[0]), "tcW:", tcW, "tcPr:", tcPr.slice(0, 120));
  });

  const sectPr = xml.match(/<w:sectPr[\s\S]*?<\/w:sectPr>/)?.[0] ?? "";
  console.log("pgSz:", sectPr.match(/<w:pgSz[^/]*\/>/)?.[0]);
  console.log("orient:", sectPr.includes('orient="landscape"') ? "landscape" : "portrait");
}

main();
