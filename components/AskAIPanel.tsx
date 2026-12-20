"use client";
import { useState, useEffect } from "react";
import Link from "next/link";

const MAX_QUESTION = 4000;

type Source = { number: number; title: string };
type Message = { role: "USER" | "ASSISTANT"; content: string; sources?: Source[] };

export default function AskAIPanel({
  workspaceId,
  workspaceName,
  noteId,
  resourceId,
  openChatId,
  showHistory = true,
  suggestions = [],
}: {
  workspaceId: string;
  workspaceName: string;
  noteId?: string;
  resourceId?: string;
  openChatId?: string;
  showHistory?: boolean;
  suggestions?: string[];
}) {
  const [messages, setMessages] = useState<Message[]>([]);        // chat on screen
  const [question, setQuestion] = useState("");                   // text in the box
  const [conversationId, setConversationId] = useState<string | null>(null); // which chat
  const [asking, setAsking] = useState(false);                    // waiting for answer
  const [error, setError] = useState("");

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
    <div className="flex flex-col h-[80vh]">
      <h2>Ask AI</h2>
      <button onClick={handleNewChat} disabled={asking}>New chat</button>
      {showHistory && (
        <Link
          href={`/workspaces/${workspaceId}/history${noteId ? `?noteId=${noteId}` : resourceId ? `?resourceId=${resourceId}` : ""}`}
        >
          History →
        </Link>
      )}
      {resourceId ? (
        <p>Ask about this resource and its linked notes. If the answer is elsewhere in {workspaceName}, I'll tell you.</p>
      ) : (
        <p>Ask questions about {workspaceName} using your PDFs and notes.</p>
      )}
      <div className="flex-1 min-h-0 overflow-y-auto">
      {messages.map((m, i) => (
        <div key={i}>
          <strong>{m.role === "USER" ? "You" : "Cognify"}</strong>
          <p style={{ whiteSpace: "pre-wrap" }}>{m.content}</p>
          {m.sources?.map((s) => (
            <small key={s.number}>[{s.number}] {s.title} </small>
          ))}
        </div>
      ))}

      {suggestions.length > 0 &&
        suggestions.map((s) => (
          <button key={s} onClick={() => handleAsk(s)} disabled={asking}>{s}</button>
        ))}
      {asking && <p>Thinking...</p>}
      {error && <p>{error}</p>}
      </div>

      {question.length > 0 && <small>{question.length} / {MAX_QUESTION}</small>}
      <input placeholder="Ask a question" value={question} maxLength={MAX_QUESTION}
        onChange={(e) => setQuestion(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleAsk()} />
      <button onClick={() => handleAsk()} disabled={asking}>Ask</button>
      <small>Your question and the matching parts of your material are sent to Google Gemini (free tier), which may use them to improve Google products. Avoid sensitive or personal information.</small>
    </div>
  );
}