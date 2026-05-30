"use client";

import { useState } from "react";
import { ChatPanel } from "@/components/ChatPanel";
import { DocumentList } from "@/components/DocumentList";
import { DocumentUpload } from "@/components/DocumentUpload";

export default function Home() {
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="min-h-screen bg-zinc-100">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <h1 className="text-xl font-semibold text-zinc-900">知识库 MVP</h1>
            <p className="mt-1 text-sm text-zinc-500">
              文档解析 · 通义向量检索 · 重排序 · 精准问答
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-6 py-6 lg:grid-cols-[360px_1fr]">
        <section className="space-y-6 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
          <DocumentUpload onUploaded={() => setRefreshKey((value) => value + 1)} />
          <DocumentList refreshKey={refreshKey} />
        </section>

        <section>
          <ChatPanel />
        </section>
      </main>
    </div>
  );
}
