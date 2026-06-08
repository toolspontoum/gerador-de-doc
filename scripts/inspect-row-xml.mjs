import fs from 'fs';

const xml = fs.readFileSync('c:/dev-pessoal/gerador-de-doc/template_extract/word/document.xml', 'utf8');

const tables = [...xml.matchAll(/<w:tbl>([\s\S]*?)<\/w:tbl>/g)];
tables.forEach((t, i) => {
  const text = [...t[1].matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map(m => m[1]).join('');
  if (text.includes('[varaivel') || text.includes('332.61')) {
    console.log('TABLE index', i, 'len', t[0].length);
    const rows = [...t[1].matchAll(/<w:tr[\s\S]*?<\/w:tr>/g)];
    console.log('Row1 snippet:', rows[1][0].slice(0, 500));
  }
});
