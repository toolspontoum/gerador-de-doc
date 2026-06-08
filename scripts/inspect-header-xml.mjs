import fs from "fs";
import JSZip from "jszip";

const zip = await JSZip.loadAsync(fs.readFileSync("templates/doc.base.docx"));
const xml = await zip.file("word/document.xml").async("string");
const getText = (b) =>
  [...b.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join("").replace(/\s+/g, " ").trim();

const body = xml.match(/<w:body>([\s\S]*)<\/w:body>/)[1];
const re = /<w:p[\s\S]*?<\/w:p>|<w:tbl>[\s\S]*?<\/w:tbl>/g;
const blocks = [...body.matchAll(re)].map((m) => m[0]);
console.log("P0:", blocks[0].slice(0, 400));
console.log("---");
const tbl17 = blocks.find((b) => getText(b).startsWith("OBJETIVOS"));
console.log("OBJ tbl rows:", [...tbl17.matchAll(/<w:tr/g)].length);
console.log(getText(tbl17).slice(0, 200));
