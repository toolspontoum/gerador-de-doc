import {
  DOC_PRIMARY,
  fitTableToPortrait,
  styleTableHeaderRow,
} from "./docx-theme";

function getBlockText(block: string): string {
  return [...block.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)]
    .map((m) => m[1])
    .join("");
}

function isSpacerParagraph(block: string): boolean {
  if (!block.startsWith("<w:p")) return false;
  if (block.includes('w:type="page"')) return false;
  return getBlockText(block).trim().length === 0;
}

function normalizeTableForPortrait(tableXml: string): string {
  let result = fitTableToPortrait(tableXml);
  result = result.replace(/<w:tblpPr[^>]*\/>/, "");
  result = result.replace(/<w:tblInd w:w="[^"]+" w:type="dxa"\/>/, `<w:tblInd w:w="0" w:type="dxa"/>`);
  result = result.replace(/<w:tblPr>([\s\S]*?)<\/w:tblPr>/, (_match, inner) => {
    const centered = inner.includes("<w:jc")
      ? inner.replace(/<w:jc w:val="[^"]*"/, '<w:jc w:val="center"')
      : `<w:jc w:val="center"/>${inner}`;
    return `<w:tblPr>${centered}</w:tblPr>`;
  });
  return result;
}

function styleFixedContentTable(tableXml: string): string {
  const rows = [...tableXml.matchAll(/<w:tr[\s\S]*?<\/w:tr>/g)].map((m) => m[0]);
  if (rows.length === 0) return tableXml;

  const headerText = getBlockText(rows[0]).trim();
  const isHeaderTable =
    headerText.startsWith("OBJETIVOS") ||
    headerText.startsWith("EIXO") ||
    headerText === "EIXOOBJETIVOS";

  if (!isHeaderTable) return tableXml;

  const styledHeader = styleTableHeaderRow(rows[0]);
  const rest = rows.slice(1).join("");
  const allRows = styledHeader + rest;
  return tableXml.replace(/<w:tr[\s\S]*<\/w:tr>/, allRows);
}

function normalizeMetadataParagraph(paragraphXml: string): string {
  let result = paragraphXml;
  result = result.replace(/<w:ind w:left="-?\d+" w:firstLine="0"\/>/, "");
  if (result.includes("<w:pPr>")) {
    if (!result.includes("<w:jc ")) {
      result = result.replace("<w:pPr>", `<w:pPr><w:jc w:val="left"/>`);
    } else {
      result = result.replace(/<w:jc w:val="[^"]*"/, '<w:jc w:val="left"');
    }
  }
  return result;
}

/** Garante ordem Período → Horário → Duração, sem mesclar parágrafos. */
export function orderCabecalhoMetadata(blocks: string[]): string[] {
  const periodoIdx = blocks.findIndex(
    (b) => b.startsWith("<w:p") && getBlockText(b).trim().startsWith("Período:"),
  );
  const horarioIdx = blocks.findIndex(
    (b) => b.startsWith("<w:p") && getBlockText(b).trim().startsWith("Horário:"),
  );
  const duracaoIdx = blocks.findIndex(
    (b) => b.startsWith("<w:p") && getBlockText(b).trim().startsWith("Duração:"),
  );
  if (horarioIdx < 0 || duracaoIdx < 0) return blocks;

  const result = blocks.map((block, index) => {
    if (index !== horarioIdx && index !== duracaoIdx) return block;
    return normalizeMetadataParagraph(block);
  });

  const ordered = [horarioIdx, duracaoIdx].sort((a, b) => a - b);
  if (ordered[1] !== ordered[0] + 1) {
    const [duracaoBlock] = result.splice(duracaoIdx, 1);
    const insertAt = horarioIdx < duracaoIdx ? horarioIdx + 1 : horarioIdx + 1;
    result.splice(insertAt, 0, duracaoBlock);
  }

  if (periodoIdx >= 0 && periodoIdx > horarioIdx) {
    const currentHorario = result.findIndex(
      (b) => b.startsWith("<w:p") && getBlockText(b).trim().startsWith("Horário:"),
    );
    if (currentHorario > 0) {
      const [periodoBlock] = result.splice(
        result.findIndex((b) => b.startsWith("<w:p") && getBlockText(b).trim().startsWith("Período:")),
        1,
      );
      result.splice(currentHorario, 0, periodoBlock);
    }
  }

  return result;
}

export function layoutFixedPages(blocks: string[]): string[] {
  return blocks
    .filter((block) => !isSpacerParagraph(block))
    .map((block) => {
      if (!block.startsWith("<w:tbl")) return block;
      return styleFixedContentTable(normalizeTableForPortrait(block));
    });
}

export function ensurePortraitParagraphSpacing(paragraphXml: string, text: string): string {
  if (!paragraphXml.startsWith("<w:p")) return paragraphXml;

  const trimmed = text.trim();
  const isTitle =
    trimmed.includes("RELATÓRIO DIÁRIO") ||
    trimmed.includes("PROGRESSIVA A PRÁTICA") ||
    trimmed.startsWith("TERMO");

  if (!isTitle) return paragraphXml;

  let result = paragraphXml;
  if (!result.includes("<w:jc ")) {
    result = result.replace("<w:pPr>", `<w:pPr><w:jc w:val="center"/>`);
  } else {
    result = result.replace(/<w:jc w:val="[^"]*"/, '<w:jc w:val="center"');
  }

  if (trimmed.includes("RELATÓRIO DIÁRIO")) {
    result = result.replace(
      /<w:color w:val="[^"]*"\/>/g,
      `<w:color w:val="${DOC_PRIMARY}"/>`,
    );
    if (!result.includes("w:color")) {
      result = result.replace(/<w:rPr>/, `<w:rPr><w:color w:val="${DOC_PRIMARY}"/>`);
    }
  }

  return result;
}

export function layoutFixedPagesWithTypography(blocks: string[]): string[] {
  return orderCabecalhoMetadata(
    layoutFixedPages(blocks).map((block) => {
      if (!block.startsWith("<w:p")) return block;
      const text = getBlockText(block);
      const normalized =
        text.trim().startsWith("Período:") ||
        text.trim().startsWith("Horário:") ||
        text.trim().startsWith("Duração:") ||
        text.trim().startsWith("Preceptor:") ||
        text.trim().startsWith("Unidade de Saúde:")
          ? normalizeMetadataParagraph(block)
          : block;
      return ensurePortraitParagraphSpacing(normalized, text);
    }),
  );
}
