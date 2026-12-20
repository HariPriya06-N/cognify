"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { primaryBtn, inputClass, bannerError } from "@/components/ui";

const MAX_QUESTION = 4000;

type Source = { number: number; title: string };
type Message = { role: "USER" | "ASSISTANT"; content: string; sources?: Source[] };

// the same title can be cited many times: show it once with all its numbers
function mergeSources(sources: Source[]) {
  const map = new Map<string, number[]>();
  for (const s of sources) {
    const list = map.get(s.title) ?? [];
    list.push(s.number);
    map.set(s.title, list);
  }
  return Array.from(map, ([title, numbers]) => ({ title, numbers }));
}

export default function AskAIPanel({
  workspaceId,
  workspaceName,
  noteId,
  resourceId,
  openChatId,
  showHistory = true,
  suggestions = [],
  onClose,
}: {
  workspaceId: string;
  workspaceName: string;
  noteId?: string;
  resourceId?: string;
  openChatId?: string;
  showHistory?: boolean;
  suggestions?: string[];
  onClose?: () => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);        // chat on screen
  const [question, setQuestion] = useState("");                   // text in the box
  const [conversationId, setConversationId] = useState<string | null>(null); // which chat
  const [asking, setAsking] = useState(false);                    // waiting for answer
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    const loadLatest = async () => {
      try {
        const listResponse = await fetch(`/api/ai/conversations?workspaceId=${workspaceId}${noteId ? `&noteId=${noteId}` : ""}${resourceId ? `&resourceId=${resourceId}` : ""}`);
        if (!listResponse.ok) return;
        const list = await listResponse.json();
        const latest = openChatId ? { id: openChatId } : list.conversations[0];
        if (!latest) return;

        const chatResponse = await fetch(`/api/ai/conversations/${latest.id}`);
        if (!chatResponse.ok) return;
        const chat = await chatResponse.json();
        if (cancelled) return;

        setMessages(
          chat.conversation.messages.map((m: { role: "USER" | "ASSISTANT"; content: string; sources: Source[] | null }) => ({
            role: m.role,
            content: m.content,
            sources: m.sources ?? undefined,
          })),
        );
        setConversationId(latest.id);
      } catch {
        // history is optional: if it fails, the panel just starts empty
      }
    };
    loadLatest();
    return () => {
      cancelled = true;
    };
  }, [workspaceId, noteId, resourceId, openChatId]);

  // keep the newest message in view
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, asking]);

  const handleNewChat = () => {
    setMessages([]);
    setConversationId(null);
    setError("");
  };

  const handleAsk = async (override?: string) => {
    const text = (override ?? question).trim();
    if (!text || asking) return;

    setAsking(true);
    setError("");
    setQuestion("");
    setMessages((prev) => [...prev, { role: "USER", content: text }]);

    try {
      const response = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, question: text, conversationId, noteId, resourceId }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);

      setMessages((prev) => [...prev, { role: "ASSISTANT", content: data.answer, sources: data.sources }]);
      if (data.conversationId) setConversationId(data.conversationId);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Something went wrong");
      setMessages((prev) => prev.slice(0, -1));   // remove the unanswered question
      setQuestion(text);                          // give it back to try again
    } finally {
      setAsking(false);
    }
  };


  return (
    <div className="flex h-[75vh] min-h-[26rem] flex-col rounded-xl border border-line bg-surface shadow-card lg:h-[calc(100vh-7rem)]">
      <div className="border-b border-line p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Ask AI</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={handleNewChat}
              disabled={asking}
              className="min-h-9 rounded-lg border border-line-strong bg-surface px-3 text-sm font-semibold text-ink transition-colors duration-150 hover:bg-sidebar disabled:opacity-60"
            >
              New chat
            </button>
            {showHistory && (
              <Link
                href={`/workspaces/${workspaceId}/history${noteId ? `?noteId=${noteId}` : resourceId ? `?resourceId=${resourceId}` : ""}`}
                className="inline-flex min-h-9 items-center rounded-lg px-2 text-sm font-semibold text-accent-ink transition-colors duration-150 hover:bg-accent-soft"
              >
                History →
              </Link>
            )}
            {onClose && (
              <button
                onClick={onClose}
                aria-label="Close Ask AI panel"
                title="Close"
                className="hidden h-9 w-9 items-center justify-center rounded-lg text-muted transition-colors duration-150 hover:bg-line hover:text-ink lg:inline-flex"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            )}
          </div>
        </div>
        {resourceId ? (
          <p className="mt-2 text-sm leading-5 text-muted">Ask about this resource and its linked notes. If the answer is elsewhere in {workspaceName}, I&apos;ll tell you.</p>
        ) : (
          <p className="mt-2 text-sm leading-5 text-muted">Ask questions about {workspaceName} using your PDFs and notes.</p>
        )}
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex flex-col ${m.role === "USER" ? "items-end" : "items-start"}`}>
            <span className="mb-1 text-sm font-semibold text-muted">{m.role === "USER" ? "You" : "Cognify"}</span>
            <p
              className={`max-w-[92%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-6 ${
                m.role === "USER" ? "rounded-br-md bg-accent text-white" : "rounded-bl-md bg-sidebar text-ink"
              }`}
            >
              {m.content}
            </p>
            {m.sources && m.sources.length > 0 && (
              <div className="mt-2 flex max-w-[92%] flex-wrap gap-1.5">
                {mergeSources(m.sources).map((s) => (
                  <span key={s.title} className="rounded-md border border-line bg-surface px-2 py-0.5 text-sm text-muted">
                    [{s.numbers.join(", ")}] {s.title}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
        {asking && <p className="animate-pulse text-sm text-muted">Thinking...</p>}
        {error && <p role="alert" className={bannerError}>{error}</p>}
      </div>

      <div className="space-y-3 border-t border-line p-4">
        {suggestions.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => handleAsk(s)}
                disabled={asking}
                className="min-h-9 rounded-full border border-line-strong bg-surface px-3 text-sm text-ink transition-colors duration-150 hover:bg-sidebar disabled:opacity-60"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {question.length > 0 && <p className="text-sm text-muted">{question.length} / {MAX_QUESTION}</p>}
        <div className="flex items-end gap-2">
          <textarea
            aria-label="Your question"
            rows={2}
            placeholder="Ask a question"
            value={question}
            maxLength={MAX_QUESTION}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleAsk();
              }
            }}
            className={`${inputClass} max-h-40 resize-none py-2`}
          />
          <button onClick={() => handleAsk()} disabled={asking} className={primaryBtn}>Ask</button>
        </div>
        <p className="text-sm leading-5 text-muted">Your question and the matching parts of your material are sent to Google Gemini (free tier), which may use them to improve Google products. Avoid sensitive or personal information.</p>
      </div>
    </div>
  );
}