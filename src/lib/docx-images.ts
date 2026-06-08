import sizeOf from "image-size";
import type JSZip from "jszip";
import type { ImagemRegistro } from "./types";
import { buildSectionTitleXml } from "./docx-theme";

const IMAGES_PER_ROW = 2;
/** Largura útil por imagem em par (~2,5 polegadas) */
const MAX_COL_WIDTH_EMU = 2400000;
const MIN_WIDTH_EMU = 457200;
const EMU_PER_PIXEL = 9525;

type ExtensaoImagem = "png" | "jpeg" | "gif";

function escapeXmlAttr(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function detectarExtensao(buffer: Buffer, mimeType: string): ExtensaoImagem {
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e) return "png";
  if (buffer[0] === 0xff && buffer[1] === 0xd8) return "jpeg";
  if (buffer[0] === 0x47 && buffer[1] === 0x49 && buffer[2] === 0x46) return "gif";

  if (mimeType === "image/png") return "png";
  if (mimeType === "image/gif") return "gif";
  if (mimeType === "image/jpeg" || mimeType === "image/jpg") return "jpeg";

  throw new Error("Formato de imagem não suportado. Use PNG, JPEG ou GIF.");
}

function calcularDimensoesEmu(buffer: Buffer, maxWidthEmu = MAX_COL_WIDTH_EMU): { cx: number; cy: number } {
  const dim = sizeOf(buffer);
  const widthPx = dim.width ?? 800;
  const heightPx = dim.height ?? 600;
  let cx = Math.round(widthPx * EMU_PER_PIXEL);
  let cy = Math.round(heightPx * EMU_PER_PIXEL);

  if (cx > maxWidthEmu) {
    const scale = maxWidthEmu / cx;
    cx = maxWidthEmu;
    cy = Math.round(cy * scale);
  }

  if (cx < MIN_WIDTH_EMU) {
    const scale = MIN_WIDTH_EMU / cx;
    cx = MIN_WIDTH_EMU;
    cy = Math.round(cy * scale);
  }

  return { cx, cy };
}

function buildTituloRegistrosXml(): string {
  return buildSectionTitleXml("Registros");
}

/** Mesma estrutura do template original (Word e Google Docs). */
function buildImagemDrawingXml(
  relId: string,
  fileName: string,
  docPrId: number,
  cx: number,
  cy: number,
): string {
  const name = escapeXmlAttr(fileName);
  return `<w:drawing><wp:inline distB="0" distT="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:effectExtent b="0" l="0" r="0" t="0"/><wp:docPr id="${docPrId}" name="${name}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="0" name="${name}"/><pic:cNvPicPr preferRelativeResize="0"/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${relId}"/><a:srcRect b="0" l="0" r="0" t="0"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"/><a:ln/></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing>`;
}

function buildImagemParagrafoXml(drawings: string[]): string {
  const runs = drawings.map((drawing) => `<w:r>${drawing}</w:r>`).join("");
  return `<w:p><w:pPr><w:spacing w:after="120" w:lineRule="auto"/><w:jc w:val="center"/></w:pPr>${runs}</w:p>`;
}

function nextRelId(relsXml: string): number {
  const ids = [...relsXml.matchAll(/Id="rId(\d+)"/g)].map((m) => Number(m[1]));
  return (ids.length ? Math.max(...ids) : 0) + 1;
}

export class DocxImageRegistry {
  private nextRelNum: number;
  private nextDocPrId = 100;
  private imageCounter = 0;
  private relsXml: string;
  private contentTypesXml: string;

  constructor(
    private zip: JSZip,
    relsXml: string,
    contentTypesXml: string,
  ) {
    this.relsXml = relsXml;
    this.contentTypesXml = contentTypesXml;
    this.nextRelNum = nextRelId(relsXml);
  }

  private ensureContentType(ext: ExtensaoImagem) {
    if (ext === "jpeg" && !this.contentTypesXml.includes('Extension="jpeg"')) {
      const jpegTypes =
        '<Default ContentType="image/jpeg" Extension="jpeg"/><Default ContentType="image/jpeg" Extension="jpg"/>';
      this.contentTypesXml = this.contentTypesXml.replace(
        /(<Default ContentType="image\/png" Extension="png"\/>)/,
        `$1${jpegTypes}`,
      );
    }
    if (ext === "gif" && !this.contentTypesXml.includes('Extension="gif"')) {
      this.contentTypesXml = this.contentTypesXml.replace(
        /(<Default ContentType="image\/png" Extension="png"\/>)/,
        '$1<Default ContentType="image/gif" Extension="gif"/>',
      );
    }
  }

  private addRelationship(mediaPath: string): string {
    const relId = `rId${this.nextRelNum++}`;
    const target = mediaPath.replace("word/", "");
    const rel = `<Relationship Id="${relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="${target}"/>`;
    this.relsXml = this.relsXml.replace("</Relationships>", `${rel}</Relationships>`);
    return relId;
  }

  async embedImagemDrawing(imagem: ImagemRegistro): Promise<string> {
    const base64 = imagem.dataBase64.replace(/\s/g, "");
    const buffer = Buffer.from(base64, "base64");

    if (buffer.length < 12) {
      throw new Error(`Imagem inválida ou corrompida: ${imagem.nome}`);
    }

    if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") {
      throw new Error(`WebP não é suportado no Word. Converta "${imagem.nome}" para PNG ou JPEG.`);
    }

    const ext = detectarExtensao(buffer, imagem.mimeType);
    this.imageCounter += 1;
    const fileName = `registro_${this.imageCounter}.${ext}`;
    const mediaPath = `word/media/${fileName}`;

    this.ensureContentType(ext);
    this.zip.file(mediaPath, buffer);

    const relId = this.addRelationship(mediaPath);
    const { cx, cy } = calcularDimensoesEmu(buffer);
    const docPrId = this.nextDocPrId++;

    return buildImagemDrawingXml(relId, fileName, docPrId, cx, cy);
  }

  async buildRegistrosXml(imagens: ImagemRegistro[]): Promise<string> {
    if (!imagens.length) return "";

    const blocos = [buildTituloRegistrosXml()];
    const drawings: string[] = [];

    for (const imagem of imagens) {
      drawings.push(await this.embedImagemDrawing(imagem));
    }

    for (let i = 0; i < drawings.length; i += IMAGES_PER_ROW) {
      blocos.push(buildImagemParagrafoXml(drawings.slice(i, i + IMAGES_PER_ROW)));
    }

    return blocos.join("");
  }

  applyPackageUpdates() {
    this.zip.file("word/_rels/document.xml.rels", this.relsXml);
    this.zip.file("[Content_Types].xml", this.contentTypesXml);
  }
}
