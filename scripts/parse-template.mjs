import fs from 'fs';

const xml = fs.readFileSync('c:/dev-pessoal/gerador-de-doc/template_extract/word/document.xml', 'utf8');

const getText = (block) =>
  [...block.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((m) => m[1]).join('');

const pageBreaks = (xml.match(/w:br w:type="page"/g) || []).length;
const sectBreaks = (xml.match(/<w:sectPr/g) || []).length;
console.log('page breaks:', pageBreaks, 'sectPr:', sectBreaks);

const keywords = ['variavel', 'varaivel', 'recomenda', 'R.A', 'Nome da Dupla', 'RELATÓRIO'];
for (const kw of keywords) {
  const idx = xml.indexOf(kw);
  if (idx >= 0) {
    const snippet = getText(xml.slice(Math.max(0, idx - 500), idx + 800)).replace(/\s+/g, ' ').trim();
    console.log('\n--- keyword:', kw, '---');
    console.log(snippet.slice(0, 400));
  }
}

let tblIdx = 0;
for (const tbl of xml.matchAll(/<w:tbl>([\s\S]*?)<\/w:tbl>/g)) {
  const content = tbl[1];
  const rows = [...content.matchAll(/<w:tr[\s\S]*?<\/w:tr>/g)];
  const rowTexts = rows.map((r) =>
    [...r[0].matchAll(/<w:tc[\s\S]*?<\/w:tc>/g)].map((c) => getText(c[0]).trim()).filter(Boolean)
  );
  const flat = rowTexts.flat().join(' ');
  if (flat.length > 3) {
    tblIdx++;
    console.log('\nTABLE', tblIdx, 'rows:', rowTexts.length, 'preview:', flat.slice(0, 120));
  }
}
