"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import ReactMarkdown, { type Components } from "react-markdown";
import { primaryBtn, inputClass, bannerError } from "@/components/ui";

const MAX_QUESTION = 4000;
const PRIVACY_TEXT =
  "Your question and the matching parts of your material are sent to Google Gemini (free tier), which may use them to improve Google products. Avoid sensitive or personal information.";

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

// how each part of an AI answer looks (bold, lists, code...)
export const mdComponents: Components = {
  p: ({ children }) => <p className="my-2 first:mt-0 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>,
  ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>,
  li: ({ children }) => <li>{children}</li>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  h1: ({ children }) => <h3 className="mb-1 mt-3 text-base font-semibold">{children}</h3>,
  h2: ({ children }) => <h3 className="mb-1 mt-3 text-base font-semibold">{children}</h3>,
  h3: ({ children }) => <h3 className="mb-1 mt-3 text-base font-semibold">{children}</h3>,
  blockquote: ({ children }) => <blockquote className="my-2 border-l-4 border-line-strong pl-3 text-muted">{children}</blockquote>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent-ink underline">{children}</a>
  ),
  pre: ({ children }) => (
    <pre className="my-2 overflow-x-auto rounded-lg bg-line p-3 text-sm leading-5 [&_code]:bg-transparent [&_code]:p-0">{children}</pre>
  ),
  code: ({ children }) => <code className="rounded bg-line px-1 py-0.5 font-mono text-[0.9em]">{children}</code>,
};

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // the browser can block the clipboard; nothing else to do
    }
  };
  return (
    <button
      onClick={copy}
      aria-label="Copy answer"
      className="mt-1 inline-flex min-h-8 items-center rounded-md px-2 text-sm font-semibold text-muted transition-colors duration-150 hover:bg-line hover:text-ink"
    >
      {copied ? "Copied ✓" : "Copy"}
    </button>
  );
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
  const [showPrivacy, setShowPrivacy] = useState(false);          // privacy note: 2 lines or full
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
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) throw new Error(data?.message || "Something went wrong");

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

  const description = resourceId
    ? `Ask about this resource and its linked notes. If the answer is elsewhere in ${workspaceName}, I'll tell you.`
    : `Ask questions about ${workspaceName} using your PDFs and notes.`;

  return (
    <div className="flex h-[75vh] min-h-[26rem] flex-col rounded-lg border border-line bg-surface shadow-card lg:h-[calc(100vh-7rem)]">
           <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2">
        <h2 className="flex items-center gap-2 whitespace-nowrap font-display text-lg font-bold">
          <Image src="/logo.svg" alt="" width={22} height={22} />
          Ask AI
        </h2>
        <div className="flex items-center">
          <button
            onClick={handleNewChat}
            disabled={asking}
            className="min-h-11 whitespace-nowrap rounded-lg px-2 text-sm font-semibold text-accent hover:bg-accent-soft disabled:opacity-60"
          >
            New chat
          </button>
          {showHistory && (
            <Link
              href={`/workspaces/${workspaceId}/history${noteId ? `?noteId=${noteId}` : resourceId ? `?resourceId=${resourceId}` : ""}`}
              className="inline-flex min-h-11 items-center whitespace-nowrap rounded-lg px-2 text-sm font-semibold text-accent hover:bg-accent-soft"
            >
              History
            </Link>
          )}
          {onClose && (
            <button
              onClick={onClose}
              aria-label="Close Ask AI panel"
              className="hidden h-11 w-11 items-center justify-center rounded-lg text-muted hover:bg-sidebar lg:inline-flex"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <div ref={scrollRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
              {/* empty chat: short intro and suggestions (they disappear once you ask) */}
        {messages.length === 0 && !asking && (
          <div className="flex flex-col items-center pt-6 text-center">
            <Image src="/logo.svg" alt="" width={48} height={48} />
            <p className="mt-3 max-w-xs text-sm leading-6 text-muted">{description}</p>
            {suggestions.length > 0 && (
              <div className="mt-4 flex w-full flex-col gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => handleAsk(s)}
                    disabled={asking}
                    className="min-h-11 rounded-lg border border-line bg-surface px-3 text-left text-sm text-ink hover:bg-accent-soft disabled:opacity-60"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex flex-col ${m.role === "USER" ? "items-end" : "items-start"}`}>
            <span className="mb-1 flex items-center gap-2 text-sm font-semibold text-muted">
                           {m.role === "ASSISTANT" && <Image src="/logo.svg" alt="" width={20} height={20} />}
              {m.role === "USER" ? "You" : "Cognify"}
            </span>
            {m.role === "USER" ? (
              <p className="max-w-[92%] whitespace-pre-wrap break-words rounded-lg rounded-lg bg-accent px-4 py-2.5 text-sm leading-6 text-white">
                {m.content}
              </p>
            ) : (
              <div className="max-w-[92%] break-words rounded-lg rounded-lg bg-sidebar px-4 py-2.5 text-sm leading-6 text-ink">
                <ReactMarkdown components={mdComponents}>{m.content}</ReactMarkdown>
              </div>
            )}
            {m.role === "ASSISTANT" && <CopyButton text={m.content} />}
            {m.sources && m.sources.length > 0 && (
              <div className="mt-1 flex max-w-[92%] flex-wrap gap-1.5">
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

      <div className="space-y-2 border-t border-line p-3">
        {question.length > 3500 && <p className="text-sm text-muted">{question.length} / {MAX_QUESTION}</p>}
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
            className={`${inputClass} max-h-32 resize-none py-2`}
          />
          <button
            onClick={() => handleAsk()}
            disabled={asking}
            aria-label="Send question"
            title="Send"
            className={`${primaryBtn} flex w-11 shrink-0 items-center justify-center px-0`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        </div>
              {/* privacy note: one line, full text on More */}
        <div className="text-sm leading-5 text-muted">
          <p>
            {showPrivacy ? PRIVACY_TEXT : "Sent to Google Gemini. Don't share sensitive info."}{" "}
            <button type="button" onClick={() => setShowPrivacy((v) => !v)} aria-expanded={showPrivacy} className="font-semibold text-accent hover:underline">
              {showPrivacy ? "Less" : "More"}
            </button>
          </p>
          {showPrivacy && (
            <Link href="/privacy" target="_blank" className="font-semibold text-accent hover:underline">
              Read the privacy page
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}