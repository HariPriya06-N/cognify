"use client";
import { useState } from "react";
import { secondaryBtn, bannerError } from "@/components/ui";

export default function SummarizeButton({ resourceId, noteId }: { resourceId?: string; noteId?: string }) {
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
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      setSummary(data.truncated ? `${data.summary}\n\n(Only the first part was summarized.)` : data.summary);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button onClick={handleSummarize} disabled={loading} className={secondaryBtn}>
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
      {error && <p role="alert" className={bannerError}>{error}</p>}
      {summary && (
        <p className="whitespace-pre-wrap rounded-lg border border-line bg-sidebar p-3 text-sm leading-6">{summary}</p>
      )}
    </div>
  );
}