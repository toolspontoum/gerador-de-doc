import fs from "fs";
import path from "path";
import JSZip from "jszip";
import { layoutFixedPagesWithTypography } from "./docx-fixed-pages";
import { DocxImageRegistry } from "./docx-images";
import { sanitizeDocumentXml, sanitizeOoxmlFragment } from "./docx-sanitize";
import {
  fitTableToPortrait,
  styleTableHeaderRow,
  toPortraitSectPr,
} from "./docx-theme";
import type { Dupla, RelatorioPayload, Turma } from "./types";
import { escapeXml } from "./docx-xml";

const PAGE_BREAK = `<w:p><w:r><w:br w:type="page"/></w:r></w:p>`;

function getBlockText(block: string): string {
  return [...block.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)]
    .map((m) => m[1])
    .join("");
}

function splitBodyBlocks(bodyInner: string): string[] {
  const re = /<w:p[\s\S]*?<\/w:p>|<w:tbl>[\s\S]*?<\/w:tbl>|<w:sectPr[\s\S]*?<\/w:sectPr>/g;
  return [...bodyInner.matchAll(re)].map((m) => m[0]);
}

function setCellText(cellXml: string, text: string): string {
  const escaped = escapeXml(text);
  let replaced = false;
  const updated = cellXml.replace(/<w:t([^>]*)>[^<]*<\/w:t>/g, () => {
    if (!replaced) {
      replaced = true;
      const preserve =
        text.startsWith(" ") || text.endsWith(" ") ? ' xml:space="preserve"' : "";
      return `<w:t${preserve}>${escaped}</w:t>`;
    }
    return "<w:t></w:t>";
  });

  if (replaced) return updated;

  const insertion = `<w:p><w:r><w:t>${escaped}</w:t></w:r></w:p>`;
  return cellXml.replace(/(<w:tc(?:>| [^>]*>))([\s\S]*)(<\/w:tc>)/, `$1${insertion}$3`);
}

function setRowCells(rowXml: string, values: string[]): string {
  const cells = [...rowXml.matchAll(/<w:tc[\s\S]*?<\/w:tc>/g)].map((m) => m[0]);
  let result = rowXml;
  values.forEach((value, index) => {
    if (cells[index]) {
      result = result.replace(cells[index], setCellText(cells[index], value));
    }
  });
  return result;
}

function replaceParagraphText(paragraphXml: string, newText: string): string {
  const escaped = escapeXml(newText);
  let replaced = false;
  return paragraphXml.replace(/<w:t([^>]*)>[^<]*<\/w:t>/g, () => {
    if (!replaced) {
      replaced = true;
      return `<w:t>${escaped}</w:t>`;
    }
    return "<w:t></w:t>";
  });
}

function replaceParagraphPartial(
  paragraphXml: string,
  search: string,
  replacement: string,
): string {
  const text = getBlockText(paragraphXml);
  if (!text.includes(search)) return paragraphXml;
  return replaceParagraphText(paragraphXml, text.replace(search, replacement));
}

function applyCabecalho(blocks: string[], cabecalho: RelatorioPayload["cabecalho"]): string[] {
  return blocks.map((block) => {
    if (!block.startsWith("<w:p")) return block;
    const text = getBlockText(block).trim();

    if (text.startsWith("TERMO")) {
      return replaceParagraphText(block, cabecalho.termo);
    }
    if (text.startsWith("Unidade de Saúde:")) {
      return replaceParagraphText(
        block,
        `Unidade de Saúde: ${cabecalho.unidade}  CNES ${cabecalho.cnes}`,
      );
    }
    if (text.startsWith("Preceptor:")) {
      return replaceParagraphText(block, `Preceptor: ${cabecalho.preceptor}`);
    }
    if (text.startsWith("Período:")) {
      return replaceParagraphText(block, `Período: ${cabecalho.periodo}`);
    }
    if (text.startsWith("Horário:")) {
      return replaceParagraphText(block, `Horário: ${cabecalho.horario}`);
    }
    if (text.startsWith("Duração:")) {
      return replaceParagraphText(block, `Duração: ${cabecalho.duracao}`);
    }
    return block;
  });
}

function extractTableRows(tableXml: string): string[] {
  return [...tableXml.matchAll(/<w:tr[\s\S]*?<\/w:tr>/g)].map((m) => m[0]);
}

function buildTableFromDuplas(templateTableXml: string, duplas: Dupla[]): string {
  const rows = extractTableRows(templateTableXml);
  if (rows.length < 3) {
    throw new Error("Template de tabela inválido.");
  }

  const headerRow = styleTableHeaderRow(rows[0]);
  const fullRowTemplate = rows[1];
  const partialRowTemplate = rows[2];

  const dataRows = duplas.flatMap((dupla) => [
    setRowCells(fullRowTemplate, [
      dupla.aluno1.ra,
      dupla.aluno1.nome,
      dupla.data,
      dupla.eixo,
      dupla.atividade,
      dupla.comentariosAvaliacao,
    ]),
    setRowCells(partialRowTemplate, [dupla.aluno2.ra, dupla.aluno2.nome, "", "", "", ""]),
  ]);

  const newRows = [headerRow, ...dataRows].join("");
  const tableWithRows = templateTableXml.replace(/<w:tr[\s\S]*<\/w:tr>/, newRows);
  return sanitizeOoxmlFragment(fitTableToPortrait(tableWithRows));
}

function buildTurmaFooter(
  footerBlocks: string[],
  turma: Turma,
  registrosXml: string,
): string {
  const comentariosIndex = footerBlocks.findIndex(
    (block) =>
      block.startsWith("<w:p") &&
      (getBlockText(block).includes("[recomendações variaeveis]") ||
        getBlockText(block).includes("Comentários adicionais")),
  );

  if (comentariosIndex < 0) {
    throw new Error("Bloco de comentários adicionais não encontrado no template.");
  }

  const before = footerBlocks
    .slice(0, comentariosIndex)
    .filter((block) => !block.startsWith("<w:p") || getBlockText(block).trim().length > 0);

  const comentariosBlock = replaceParagraphPartial(
    footerBlocks[comentariosIndex],
    "[recomendações variaeveis]",
    turma.comentariosAdicionais,
  );

  const after = footerBlocks.slice(comentariosIndex + 1);

  // Registros sempre imediatamente antes dos comentários adicionais
  return sanitizeOoxmlFragment(
    [...before, registrosXml, comentariosBlock, ...after].join(""),
  );
}

async function buildTurmaSection(
  templateTable: string,
  templateFooter: string[],
  turma: Turma,
  imageRegistry: DocxImageRegistry,
): Promise<string> {
  const table = buildTableFromDuplas(templateTable, turma.duplas);
  const registrosXml = await imageRegistry.buildRegistrosXml(turma.registros ?? []);
  const footer = buildTurmaFooter(templateFooter, turma, registrosXml);
  return `${PAGE_BREAK}${table}${footer}`;
}

export async function gerarDocumentoDocx(payload: RelatorioPayload): Promise<Buffer> {
  const templatePath = path.join(process.cwd(), "templates", "doc.base.docx");
  const templateBuffer = fs.readFileSync(templatePath);
  const zip = await JSZip.loadAsync(templateBuffer);

  const documentXml = await zip.file("word/document.xml")!.async("string");
  const bodyMatch = documentXml.match(/<w:body>([\s\S]*)<\/w:body>/);
  if (!bodyMatch) throw new Error("document.xml sem w:body.");

  const blocks = splitBodyBlocks(bodyMatch[1]);
  const exampleTableIndex = blocks.findIndex(
    (b) => b.startsWith("<w:tbl") && getBlockText(b).includes("332.61.7629"),
  );
  const templateTableIndex = blocks.findIndex(
    (b) => b.startsWith("<w:tbl") && getBlockText(b).includes("[varaivel.cpf]"),
  );
  const sectPrIndex = blocks.findIndex((b) => b.startsWith("<w:sectPr"));

  if (exampleTableIndex < 0 || templateTableIndex < 0 || sectPrIndex < 0) {
    throw new Error("Não foi possível localizar seções do template.");
  }

  const fixedBlocks = layoutFixedPagesWithTypography(
    applyCabecalho(blocks.slice(0, exampleTableIndex), payload.cabecalho),
  );
  const templateTable = blocks[templateTableIndex];
  const templateFooter = blocks.slice(templateTableIndex + 1, sectPrIndex);
  const sectPr = blocks[sectPrIndex];
  const portraitSectPr = toPortraitSectPr(sectPr);

  const relsXml = await zip.file("word/_rels/document.xml.rels")!.async("string");
  const contentTypesXml = await zip.file("[Content_Types].xml")!.async("string");
  const imageRegistry = new DocxImageRegistry(zip, relsXml, contentTypesXml);

  const turmaSections: string[] = [];
  for (let index = 0; index < payload.turmas.length; index++) {
    turmaSections.push(
      await buildTurmaSection(
        templateTable,
        templateFooter,
        payload.turmas[index],
        imageRegistry,
      ),
    );
  }

  imageRegistry.applyPackageUpdates();

  const newBody = [...fixedBlocks, ...turmaSections, portraitSectPr].join("");

  const documentOpenTag =
    documentXml.match(/<w:document[^>]*>/)?.[0] ??
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">`;

  const finalXml = sanitizeDocumentXml(
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>${documentOpenTag}<w:body>${newBody}</w:body></w:document>`,
  );

  zip.file("word/document.xml", finalXml);
  const output = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });
  return Buffer.from(output);
}
