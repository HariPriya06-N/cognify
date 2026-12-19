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
    <>
      <button onClick={handleLogout} disabled={busy}>Logout</button>
      {error && <span className="text-red-600"> {error}</span>}
    </>
  );
}