import fs from 'fs';

const xml = fs.readFileSync('c:/dev-pessoal/gerador-de-doc/template_extract/word/document.xml', 'utf8');

const getText = (block) =>
  [...block.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join('');

const bodyMatch = xml.match(/<w:body>([\s\S]*)<\/w:body>/);
const body = bodyMatch[1];

const tokenRe = /<w:p[\s\S]*?<\/w:p>|<w:tbl>[\s\S]*?<\/w:tbl>|<w:sectPr[\s\S]*?\/>/g;
let idx = 0;
for (const m of body.matchAll(tokenRe)) {
  const block = m[0];
  idx++;
  if (block.startsWith('<w:p')) {
    const t = getText(block).replace(/\s+/g, ' ').trim();
    if (t) console.log(`${idx} P: ${t.slice(0, 120)}`);
  } else if (block.startsWith('<w:tbl')) {
    const rows = [...block.matchAll(/<w:tr[\s\S]*?<\/w:tr>/g)];
    const preview = getText(rows[0]?.[0] || block).replace(/\s+/g, ' ').slice(0, 80);
    console.log(`${idx} TBL(${rows.length} rows): ${preview}`);
  } else if (block.startsWith('<w:sectPr')) {
    console.log(`${idx} --- sectPr ---`);
  }
}
