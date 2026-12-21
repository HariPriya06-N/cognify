"use client";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import AskAIPanel from "@/components/AskAIPanel";
import Skeleton from "@/components/Skeleton";
import { secondaryBtn, bannerError, backBtn } from "@/components/ui";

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
  const panelRef = useRef<HTMLDivElement>(null);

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

  // on phones the chat is below the list, so bring it into view
  const handlePick = (chatId: string) => {
    setSelectedId(chatId);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      panelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-11 w-28" />
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }
  if (failed) {
    return (
      <div className="mx-auto max-w-md space-y-3 rounded-xl border border-line bg-surface p-6 text-center shadow-card">
        <p role="alert" className={bannerError}>Could not load your chats.</p>
        <button onClick={loadChats} className={secondaryBtn}>Try again</button>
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
      <button onClick={() => router.push(backLink)} className={backBtn}>← Back</button>
      <h1 className="text-2xl font-semibold">Chat history</h1>
      <p className="mt-1 text-sm text-muted">{scopeText}</p>

      {chats.length === 0 ? (
        <div className="mt-6 rounded-xl border border-line bg-surface p-8 text-center shadow-card">
          <p className="font-semibold">No chats yet</p>
          <p className="mt-1 text-sm text-muted">Ask the AI a question first, and it will show up here.</p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 lg:grid-cols-[20rem_minmax(0,1fr)] lg:items-start lg:gap-6">
          <div className="lg:sticky lg:top-20">
            <h2 className="mb-2 text-sm font-semibold text-muted">Your chats ({chats.length})</h2>
            <div className="max-h-64 space-y-2 overflow-y-auto lg:max-h-[calc(100vh-10rem)]">
              {chats.map((chat) => {
                const active = chat.id === selectedId;
                return (
                  <button
                    key={chat.id}
                    type="button"
                    onClick={() => handlePick(chat.id)}
                    aria-current={active ? "true" : undefined}
                    className={`block w-full rounded-lg border p-3 text-left transition-colors duration-150 ${
                      active ? "border-accent bg-accent-soft" : "border-line bg-surface hover:bg-sidebar"
                    }`}
                  >
                    <span className="line-clamp-2 break-words text-sm font-semibold">{chat.title}</span>
                    <span className="mt-1 block truncate text-sm text-muted">{scopeLabel(chat)}</span>
                    <span className="block text-sm text-muted">{new Date(chat.updatedAt).toLocaleDateString()}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div ref={panelRef} className="min-w-0 scroll-mt-20">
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
              <p className="rounded-xl border border-line bg-surface p-6 text-center text-sm text-muted">Pick a chat.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}