import { promises as fs } from "fs";
import path from "path";

export interface DocumentRecord {
  id: string;
  filename: string;
  size: number;
  chunkCount: number;
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(DATA_DIR, "documents.json");

async function ensureStore(): Promise<DocumentRecord[]> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(STORE_PATH, "utf-8");
    return JSON.parse(raw) as DocumentRecord[];
  } catch {
    return [];
  }
}

async function writeStore(records: DocumentRecord[]): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(STORE_PATH, JSON.stringify(records, null, 2), "utf-8");
}

export async function listDocuments(): Promise<DocumentRecord[]> {
  const records = await ensureStore();
  return records.sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );
}

export async function getDocument(id: string): Promise<DocumentRecord | undefined> {
  const records = await ensureStore();
  return records.find((record) => record.id === id);
}

export async function addDocument(
  record: DocumentRecord,
): Promise<DocumentRecord> {
  const records = await ensureStore();
  records.push(record);
  await writeStore(records);
  return record;
}

export async function removeDocument(id: string): Promise<boolean> {
  const records = await ensureStore();
  const next = records.filter((record) => record.id !== id);
  if (next.length === records.length) {
    return false;
  }
  await writeStore(next);
  return true;
}
