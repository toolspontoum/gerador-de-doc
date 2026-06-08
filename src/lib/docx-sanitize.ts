/** Remove metadados do Google/Word que corrompem reutilização de blocos. */
export function sanitizeOoxmlFragment(xml: string): string {
  return xml
    .replace(/\s+w14:paraId="[^"]*"/g, "")
    .replace(/\s+w14:textId="[^"]*"/g, "")
    .replace(/\s+w:rsidR="[^"]*"/g, "")
    .replace(/\s+w:rsidRPr="[^"]*"/g, "")
    .replace(/\s+w:rsidRDefault="[^"]*"/g, "")
    .replace(/\s+w:rsidP="[^"]*"/g, "")
    .replace(/\s+w:rsidDel="[^"]*"/g, "");
}

export function sanitizeDocumentXml(xml: string): string {
  return sanitizeOoxmlFragment(xml);
}
