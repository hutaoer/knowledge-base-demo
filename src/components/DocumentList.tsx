"use client";

import { useCallback, useEffect, useState } from "react";

export interface DocumentItem {
  id: string;
  filename: string;
  size: number;
  chunkCount: number;
  createdAt: string;
}

interface DocumentListProps {
  refreshKey: number;
}

function formatSize(size: number): string {
  if (size < 1024) {
    return `${size} B`;
  }
  if (size < 1024 * 1024) {
    return `${(size / 1024).toFixed(1)} KB`;
  }
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentList({ refreshKey }: DocumentListProps) {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/documents");
      const data = (await response.json()) as {
        documents?: DocumentItem[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error ?? "加载文档失败");
      }

      setDocuments(data.documents ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载文档失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDocuments();
  }, [loadDocuments, refreshKey]);

  async function handleDelete(id: string) {
    setDeletingId(id);
    setError(null);

    try {
      const response = await fetch(`/api/documents/${id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "删除失败");
      }

      setDocuments((prev) => prev.filter((doc) => doc.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "删除失败");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-900">文档列表</h2>
        <button
          type="button"
          onClick={() => void loadDocuments()}
          className="text-xs text-zinc-500 hover:text-zinc-800"
        >
          刷新
        </button>
      </div>

      {loading ? <p className="text-sm text-zinc-500">加载中...</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {!loading && documents.length === 0 ? (
        <p className="rounded-lg border border-dashed border-zinc-200 p-4 text-sm text-zinc-500">
          暂无文档，请先上传。
        </p>
      ) : null}

      <ul className="space-y-2">
        {documents.map((doc) => (
          <li
            key={doc.id}
            className="rounded-lg border border-zinc-200 bg-white p-3 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-zinc-900">
                  {doc.filename}
                </p>
                <p className="mt-1 text-xs text-zinc-500">
                  {formatSize(doc.size)} · {doc.chunkCount} 个分块
                </p>
              </div>
              <button
                type="button"
                disabled={deletingId === doc.id}
                onClick={() => void handleDelete(doc.id)}
                className="shrink-0 rounded-md border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-60"
              >
                {deletingId === doc.id ? "删除中" : "删除"}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
