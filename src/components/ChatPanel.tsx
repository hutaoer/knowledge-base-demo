"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

interface SourceReference {
  docId: string;
  filename: string;
  excerpt: string;
  score: number;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceReference[];
}

export function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const question = input.trim();
    if (!question || loading) {
      return;
    }

    const userMessage: ChatMessage = {
      id: crypto.randomUUID(),
      role: "user",
      content: question,
    };

    const assistantId = crypto.randomUUID();
    setMessages((prev) => [
      ...prev,
      userMessage,
      { id: assistantId, role: "assistant", content: "" },
    ]);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: question }),
      });

      if (!response.ok || !response.body) {
        const data = (await response.json()) as { error?: string };
        throw new Error(data.error ?? "问答失败");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.startsWith("data: ")) {
            continue;
          }

          const payload = line.slice(6).trim();
          if (payload === "[DONE]") {
            continue;
          }

          const event = JSON.parse(payload) as
            | { type: "token"; content: string }
            | { type: "sources"; sources: SourceReference[] }
            | { type: "error"; message: string };

          if (event.type === "error") {
            throw new Error(event.message);
          }

          if (event.type === "sources") {
            setMessages((prev) =>
              prev.map((message) =>
                message.id === assistantId
                  ? { ...message, sources: event.sources }
                  : message,
              ),
            );
          }

          if (event.type === "token") {
            setMessages((prev) =>
              prev.map((message) =>
                message.id === assistantId
                  ? { ...message, content: message.content + event.content }
                  : message,
              ),
            );
          }
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "问答失败";
      setError(message);
      setMessages((prev) => prev.filter((item) => item.id !== assistantId));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-full min-h-[640px] flex-col rounded-2xl border border-zinc-200 bg-white shadow-sm">
      <div className="border-b border-zinc-200 px-5 py-4">
        <h2 className="text-base font-semibold text-zinc-900">知识库问答</h2>
        <p className="mt-1 text-sm text-zinc-500">
          基于已上传文档进行向量检索、重排序与精准回答
        </p>
      </div>

      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {messages.length === 0 ? (
          <div className="rounded-xl bg-zinc-50 p-4 text-sm text-zinc-500">
            上传文档后，在这里提问。例如：「这份文档的核心结论是什么？」
          </div>
        ) : null}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                message.role === "user"
                  ? "bg-zinc-900 text-white"
                  : "bg-zinc-100 text-zinc-900"
              }`}
            >
              <p className="whitespace-pre-wrap">
                {message.content || (loading ? "思考中..." : "")}
              </p>

              {message.sources && message.sources.length > 0 ? (
                <div className="mt-3 border-t border-zinc-200 pt-3">
                  <p className="mb-2 text-xs font-medium text-zinc-600">引用来源</p>
                  <div className="space-y-2">
                    {message.sources.map((source) => (
                      <div
                        key={`${source.docId}-${source.excerpt}`}
                        className="rounded-lg bg-white/80 p-2 text-xs text-zinc-700"
                      >
                        <p className="font-medium">{source.filename}</p>
                        <p className="mt-1 text-zinc-500">{source.excerpt}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(event) => void handleSubmit(event)}
        className="border-t border-zinc-200 px-5 py-4"
      >
        {error ? <p className="mb-2 text-sm text-red-600">{error}</p> : null}
        <div className="flex gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="输入你的问题..."
            disabled={loading}
            className="flex-1 rounded-xl border border-zinc-300 px-4 py-3 text-sm outline-none ring-blue-500 focus:ring-2 disabled:bg-zinc-50"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "生成中" : "发送"}
          </button>
        </div>
      </form>
    </div>
  );
}
