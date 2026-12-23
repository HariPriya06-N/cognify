import { useEffect } from "react";

// sets the browser tab text to "<title> | Cognify" while the page is open
export function useDocumentTitle(title: string) {
  useEffect(() => {
    if (!title) return;
    const previous = document.title;
    document.title = `${title} | Cognify`;
    return () => {
      document.title = previous;
    };
  }, [title]);
}