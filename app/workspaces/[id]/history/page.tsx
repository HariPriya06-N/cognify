"use client";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect } from "react";
import AskAIPanel from "@/components/AskAIPanel";
import Skeleton from "@/components/Skeleton";
import LogoutButton from "@/components/LogoutButton";

type Chat = {
  id: string;
  title: string;
  updatedAt: string;
  noteId: string | null;
  resourceId: string | null;
  note: { title: string } | null;
  resource: { title: string } | null;
};

// Says where a chat was asked
function scopeLabel(chat: Chat) {
  if (chat.resource) return `Resource: ${chat.resource.title}`;
  if (chat.note) return `Note: ${chat.note.title}`;
  return "Workspace";
}

export default function ChatHistoryPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const noteId = searchParams.get("noteId");
  const resourceId = searchParams.get("resourceId");
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [workspaceName, setWorkspaceName] = useState("");

   const loadChats = async () => {
    setLoading(true);
    setFailed(false);
    try {
      const response = await fetch(
        `/api/ai/conversations?workspaceId=${id}${noteId ? `&noteId=${noteId}` : ""}${resourceId ? `&resourceId=${resourceId}` : ""}`,
      );
      if (response.status === 401) {
        router.push("/login");
        return;
      }
      if (!response.ok) {
        setFailed(true);
        return;
      }
      const data = await response.json();
      setChats(data.conversations);
      setSelectedId(data.conversations[0]?.id ?? null);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChats();
  }, [id, noteId, resourceId]);

    useEffect(() => {
    fetch(`/api/workspaces/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((w) => {
        if (w) setWorkspaceName(w.name);
      })
      .catch(() => {});
  }, [id]);

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (failed) {
    return (
      <div>
        <p>Could not load your chats.</p>
        <button onClick={loadChats}>Try again</button>
      </div>
    );
  }

  const selected = chats.find((c) => c.id === selectedId);
  const backLink = noteId
    ? `/notes/${noteId}`
    : resourceId
      ? `/resources/${resourceId}`
      : `/workspaces/${id}`;
  const scopeText = noteId
    ? "Chats you asked in this note"
    : resourceId
      ? "Chats you asked in this resource"
      : "Chats you asked on the workspace page";

  return (
    <div>
      <button onClick={() => router.push(backLink)}>← Back</button>
      <LogoutButton />
      <h1>Chat history</h1>
      <p>{scopeText}</p>
      {chats.length === 0 && <p>No chats yet. Ask the AI a question first.</p>}
      <div className="flex gap-6 items-start">
        <div className="w-1/3">
          {chats.map((chat) => (
            <div
              key={chat.id}
              onClick={() => setSelectedId(chat.id)}
              className={chat.id === selectedId ? "bg-gray-200 p-2" : "p-2"}
              style={{ cursor: "pointer" }}
            >
              <p>{chat.title}</p>
              <small>
                {new Date(chat.updatedAt).toLocaleDateString()}
              </small>
            </div>
          ))}
        </div>
        <div className="w-2/3">
          {selected ? (
            <AskAIPanel
              key={selected.id}
              workspaceId={id}
              workspaceName={workspaceName || "this workspace"}
              noteId={selected.noteId ?? undefined}
              resourceId={selected.resourceId ?? undefined}
              openChatId={selected.id}
              showHistory={false}
            />
          ) : (
            <p>Pick a chat.</p>
          )}
        </div>
      </div>
    </div>
  );
}