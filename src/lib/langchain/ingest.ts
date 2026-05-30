import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { v4 as uuidv4 } from "uuid";
import { getEmbeddings } from "@/lib/langchain/embeddings";
import { addDocument } from "@/lib/metadata-store";
import { addDocuments } from "@/lib/milvus/store";
import { parseDocument } from "@/lib/parsers";
import { config } from "@/lib/config";

export interface IngestResult {
  docId: string;
  filename: string;
  chunkCount: number;
}

export async function ingestFile(
  filename: string,
  buffer: Buffer,
): Promise<IngestResult> {
  const text = (await parseDocument(filename, buffer)).trim();
  if (!text) {
    throw new Error("未能从文件中解析出有效文本");
  }

  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: config.chunkSize,
    chunkOverlap: config.chunkOverlap,
  });

  const chunks = await splitter.splitText(text);
  if (chunks.length === 0) {
    throw new Error("文档分块失败");
  }

  const docId = uuidv4();
  const embeddings = getEmbeddings();
  const vectors = await embeddings.embedDocuments(chunks);

  const records = chunks.map((content, index) => ({
    id: uuidv4(),
    docId,
    filename,
    chunkIndex: index,
    content,
    vector: vectors[index],
  }));

  await addDocuments(records);
  await addDocument({
    id: docId,
    filename,
    size: buffer.byteLength,
    chunkCount: chunks.length,
    createdAt: new Date().toISOString(),
  });

  return {
    docId,
    filename,
    chunkCount: chunks.length,
  };
}
