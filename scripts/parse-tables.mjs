import fs from 'fs';

const xml = fs.readFileSync('c:/dev-pessoal/gerador-de-doc/template_extract/word/document.xml', 'utf8');

const getText = (block) =>
  [...block.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join('');

let tblIdx = 0;
for (const tbl of xml.matchAll(/<w:tbl>([\s\S]*?)<\/w:tbl>/g)) {
  const content = tbl[1];
  const rows = [...content.matchAll(/<w:tr[\s\S]*?<\/w:tr>/g)];
  const rowTexts = rows.map((r) =>
    [...r[0].matchAll(/<w:tc[\s\S]*?<\/w:tc>/g)].map((c) => getText(c[0]).trim().replace(/\s+/g, ' '))
  );
  const flat = rowTexts.flat().join(' ');
  if (flat.includes('R.A') || flat.includes('[varaivel')) {
    tblIdx++;
    console.log('\n======== TABLE', tblIdx, '========');
    rowTexts.forEach((cells, i) => {
      console.log(`Row ${i} (${cells.length} cols):`, cells.map((c) => c.slice(0, 80)).join(' | '));
    });
  }
}

// Also dump structure before first table (fixed content sections)
const bodyMatch = xml.match(/<w:body>([\s\S]*)<\/w:body>/);
const beforeTable = bodyMatch[1].split('<w:tbl>')[0];
const paras = [...beforeTable.matchAll(/<w:p[\s\S]*?<\/w:p>/g)]
  .map((p) => getText(p[0]).trim().replace(/\s+/g, ' '))
  .filter(Boolean);
console.log('\n======== FIXED HEADER PARAGRAPHS (first section) ========');
paras.forEach((p, i) => console.log(i + 1, p.slice(0, 100)));
