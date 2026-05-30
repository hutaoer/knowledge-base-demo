const SUPPORTED_EXTENSIONS = [".txt", ".md", ".pdf"] as const;

export type SupportedExtension = (typeof SUPPORTED_EXTENSIONS)[number];

export function getSupportedExtension(filename: string): SupportedExtension | null {
  const lower = filename.toLowerCase();
  const ext = SUPPORTED_EXTENSIONS.find((item) => lower.endsWith(item));
  return ext ?? null;
}

export function assertSupportedFile(filename: string): SupportedExtension {
  const ext = getSupportedExtension(filename);
  if (!ext) {
    throw new Error("仅支持 .txt、.md、.pdf 文件");
  }
  return ext;
}

async function parsePdf(buffer: Buffer): Promise<string> {
  const { PDFParse } = await import("pdf-parse");
  const parser = new PDFParse({ data: buffer });
  try {
    const result = await parser.getText();
    return result.text ?? "";
  } finally {
    await parser.destroy();
  }
}

export async function parseDocument(
  filename: string,
  buffer: Buffer,
): Promise<string> {
  const ext = assertSupportedFile(filename);

  if (ext === ".pdf") {
    return parsePdf(buffer);
  }

  return buffer.toString("utf-8");
}
