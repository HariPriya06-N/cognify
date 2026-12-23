"use client";
import { useEffect } from "react";
import ErrorView from "@/components/ErrorView";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error); // the details stay in the console, never on screen
  }, [error]);
  return <ErrorView reset={reset} digest={error.digest} fullPage />;
}