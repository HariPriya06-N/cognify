"use client";
import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { softBtn, bannerError } from "@/components/ui";
import { mdComponents } from "@/components/AskAIPanel";

export default function SummarizeButton({
  resourceId,
  noteId,
  floating = false,
  inline = false,
}: {
  resourceId?: string;
  noteId?: string;
  floating?: boolean; // summary opens as a box under the button (note page)
  inline?: boolean;   // button joins its parent's row; summary takes its own line
}) {
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSummarize = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/ai/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceId, noteId }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data) throw new Error(data?.message || "Something went wrong");
      setSummary(data.truncated ? `${data.summary}\n\n(Only the first part was summarized.)` : data.summary);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const boxPos = inline
    ? "order-last w-full bg-sidebar"
    : floating
      ? "absolute right-0 top-full z-20 mt-2 max-h-[60vh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto bg-surface shadow-card-hover"
      : "bg-sidebar";
  const errPos = inline
    ? "order-last w-full"
    : floating
      ? "absolute right-0 top-full z-20 mt-2 w-[min(24rem,calc(100vw-2rem))]"
      : "";

  return (
    <div className={inline ? "contents" : floating ? "relative" : "space-y-2"}>
      <div className="flex flex-wrap gap-2">
        <button onClick={handleSummarize} disabled={loading} className={softBtn}>
          {loading ? "Summarizing..." : "Summarize"}
        </button>
        {summary && (
          <button
            onClick={() => setSummary("")}
            className="min-h-11 rounded-lg px-3 text-sm font-semibold text-muted transition-colors duration-150 hover:bg-line hover:text-ink"
          >
            Hide
          </button>
        )}
      </div>
      {error && <p role="alert" className={`${bannerError} ${errPos}`}>{error}</p>}
      {summary && (
        <div className={`break-words rounded-lg border border-line p-3 text-sm leading-6 ${boxPos}`}>
          <ReactMarkdown components={mdComponents}>{summary}</ReactMarkdown>
        </div>
      )}
    </div>
  );
}