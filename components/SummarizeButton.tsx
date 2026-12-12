"use client";
import { useState } from "react";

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
    <div>
      <button onClick={handleSummarize} disabled={loading}>{loading ? "Summarizing..." : "Summarize"}</button>
      {summary && <button onClick={() => setSummary("")}>Hide</button>}
      {error && <p>{error}</p>}
      {summary && <p style={{ whiteSpace: "pre-wrap" }}>{summary}</p>}
    </div>
  );
}