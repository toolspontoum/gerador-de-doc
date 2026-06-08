import fs from "fs";
import JSZip from "jszip";

async function main() {
  const zip = await JSZip.loadAsync(fs.readFileSync("templates/doc.base.docx"));
  const xml = await zip.file("word/document.xml")!.async("string");
  const sectPr = xml.match(/<w:sectPr[\s\S]*?<\/w:sectPr>/)?.[0] ?? "";
  console.log(sectPr);

  const getText = (b: string) =>
    [...b.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");
  const tbl = [...xml.matchAll(/<w:tbl>([\s\S]*?)<\/w:tbl>/g)].find((t) =>
    getText(t[0]).includes("[varaivel"),
  )![1];
  const grid = tbl.match(/<w:tblGrid>[\s\S]*?<\/w:tblGrid>/)?.[0] ?? "";
  console.log("\nGRID:\n", grid);
}

main();
