/** Cores alinhadas ao tema da ferramenta web */
import { escapeXml } from "./docx-xml";

export const DOC_PRIMARY = "1E5A8A";
export const DOC_PRIMARY_LIGHT = "E8F2F8";
export const DOC_ACCENT = "2D7AB8";
export const DOC_TEXT = "1A1F2E";
export const DOC_FONT = "Calibri";

/** Largura original da tabela no template (paisagem) */
export const TABLE_WIDTH_LANDSCAPE = 14730;
/** Largura útil em página retrato A4 com margens do template */
export const TABLE_WIDTH_PORTRAIT = 9072;

function addCellShading(cellXml: string, fill: string): string {
  const shd = `<w:shd w:val="clear" w:color="auto" w:fill="${fill}"/>`;

  if (/<w:tcPr\s*\/>/.test(cellXml)) {
    return cellXml.replace(/<w:tcPr\s*\/>/, `<w:tcPr>${shd}</w:tcPr>`);
  }
  if (cellXml.includes("<w:tcPr>")) {
    return cellXml.replace("<w:tcPr>", `<w:tcPr>${shd}`);
  }
  return cellXml.replace("<w:tc>", `<w:tc><w:tcPr>${shd}</w:tcPr>`);
}

function setRunTextWhite(cellXml: string): string {
  return cellXml.replace(/<w:rPr>((?:(?!<\/w:rPr>)[\s\S])*)<\/w:rPr>/g, (match, inner) => {
    if (inner.includes("w:color")) {
      return match.replace(/<w:color w:val="[^"]*"\/>/, '<w:color w:val="FFFFFF"/>');
    }
    return `<w:rPr><w:color w:val="FFFFFF"/>${inner}</w:rPr>`;
  });
}

export function styleTableHeaderRow(rowXml: string): string {
  const cells = [...rowXml.matchAll(/<w:tc[\s\S]*?<\/w:tc>/g)].map((m) => m[0]);
  let result = rowXml;

  cells.forEach((cell) => {
    let styled = addCellShading(cell, DOC_PRIMARY);
    styled = setRunTextWhite(styled);
    result = result.replace(cell, styled);
  });

  return result;
}

export function fitTableToPortrait(tableXml: string): string {
  let result = tableXml.replace(/<w:tblpPr[^>]*\/>/, "");
  const tblWMatch = result.match(/<w:tblW w:w="([^"]+)" w:type="dxa"\/>/);
  if (!tblWMatch) return result;

  const currentWidth = parseFloat(tblWMatch[1]);
  if (currentWidth <= TABLE_WIDTH_PORTRAIT) return result;

  const scale = TABLE_WIDTH_PORTRAIT / currentWidth;

  result = result.replace(
    /<w:tblW w:w="[^"]+" w:type="dxa"\/>/,
    `<w:tblW w:w="${TABLE_WIDTH_PORTRAIT}" w:type="dxa"/>`,
  );

  result = result.replace(/<w:gridCol w:w="([^"]+)"/g, (_, width) => {
    const scaled = Math.max(400, Math.round(parseFloat(width) * scale));
    return `<w:gridCol w:w="${scaled}"`;
  });

  return result;
}

export function toPortraitSectPr(sectPrXml: string): string {
  return sectPrXml
    .replace(/\s*w:orient="landscape"/g, "")
    .replace(
      /<w:pgSz w:h="11906" w:w="16838"(?:\s*w:orient="landscape")?\/>/,
      '<w:pgSz w:w="11906" w:h="16838"/>',
    )
    .replace(
      /<w:pgSz w:w="16838" w:h="11906"(?:\s*w:orient="landscape")?\/>/,
      '<w:pgSz w:w="11906" w:h="16838"/>',
    );
}

export function buildPortraitSectionStart(sectPrXml: string): string {
  const portrait = toPortraitSectPr(sectPrXml);
  return `<w:p><w:pPr>${portrait}</w:pPr></w:p>`;
}

export function buildSectionTitleXml(title: string): string {
  const safeTitle = escapeXml(title);
  return `<w:p><w:pPr><w:spacing w:before="240" w:after="160" w:line="276" w:lineRule="auto"/><w:jc w:val="left"/><w:rPr><w:rFonts w:ascii="${DOC_FONT}" w:hAnsi="${DOC_FONT}"/><w:color w:val="${DOC_PRIMARY}"/><w:b w:val="1"/><w:sz w:val="24"/></w:rPr></w:pPr><w:r><w:rPr><w:rFonts w:ascii="${DOC_FONT}" w:hAnsi="${DOC_FONT}"/><w:color w:val="${DOC_PRIMARY}"/><w:b w:val="1"/><w:sz w:val="24"/></w:rPr><w:t>${safeTitle}</w:t></w:r></w:p>`;
}
