import fs from "fs";
import JSZip from "jszip";
import { styleTableHeaderRow } from "../src/lib/docx-theme";

async function main() {
  const zip = await JSZip.loadAsync(fs.readFileSync("templates/doc.base.docx"));
  const xml = await zip.file("word/document.xml")!.async("string");
  const getText = (b: string) =>
    [...b.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("");

  const tbl = [...xml.matchAll(/<w:tbl>([\s\S]*?)<\/w:tbl>/g)].find((t) =>
    getText(t[0]).includes("[varaivel"),
  )![1];
  const row0 = [...tbl.matchAll(/<w:tr[\s\S]*?<\/w:tr>/g)][0][0];
  const cell2 = [...styleTableHeaderRow(row0).matchAll(/<w:tc[\s\S]*?<\/w:tc>/g)][2][0];
  console.log(cell2.slice(0, 1200));
}

main();
