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
  )!;
  const row0 = [...tbl[1].matchAll(/<w:tr[\s\S]*?<\/w:tr>/g)][0][0];
  const styled = styleTableHeaderRow(row0);
  [...styled.matchAll(/<w:tc[\s\S]*?<\/w:tc>/g)].forEach((c, i) =>
    console.log(i, JSON.stringify(getText(c[0]))),
  );
}

main();
