"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";

// Logout button every page can use. Goes to /login only when the server really cleared the cookie.
export default function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleLogout = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/logout", { method: "POST" });
      if (response.ok) {
        router.push("/login");
        return;
      }
      setError("Could not log out. Try again.");
    } catch {
      setError("Network problem. Try again.");
    }
    setBusy(false);
  };

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        onClick={handleLogout}
        disabled={busy}
        className="-ml-2 min-h-9 rounded-lg px-2 text-sm font-medium text-muted transition-colors duration-150 hover:bg-line hover:text-ink disabled:opacity-60"
      >
        {busy ? "Logging out..." : "Log out"}
      </button>
      {error && <span className="text-sm text-danger-ink">{error}</span>}
    </div>
  );
}