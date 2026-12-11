"use client";
import { useState } from "react";

type Source = { number: number; title: string };
type Message = { role: "USER" | "ASSISTANT"; content: string; sources?: Source[] };

export default function AskAIPanel({ workspaceId, workspaceName }: { workspaceId: string; workspaceName: string }) {
  const [messages, setMessages] = useState<Message[]>([]);        // chat on screen
  const [question, setQuestion] = useState("");                   // text in the box
  const [conversationId, setConversationId] = useState<string | null>(null); // which chat
  const [asking, setAsking] = useState(false);                    // waiting for answer
  const [error, setError] = useState("");

  const handleAsk = async () => {
    const text = question.trim();
    if (!text || asking) return;

    setAsking(true);
    setError("");
    setQuestion("");
    setMessages((prev) => [...prev, { role: "USER", content: text }]);

    try {
      const response = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, question: text, conversationId }),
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
      <p>Ask questions about {workspaceName} using your PDFs and notes.</p>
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

      {asking && <p>Thinking...</p>}
      {error && <p>{error}</p>}
      </div>

      <input placeholder="Ask a question" value={question} maxLength={1000}
        onChange={(e) => setQuestion(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && handleAsk()} />
      <button onClick={handleAsk} disabled={asking}>Ask</button>
    </div>
  );
}