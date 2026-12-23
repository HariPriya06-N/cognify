"use client";
import { useEffect, useRef, useState } from "react";
import { secondaryBtn } from "@/components/ui";

const MIN_WIDTH = 320;
const MAX_WIDTH = 720;
const DEFAULT_WIDTH = 420;

// Content on the left, a closable and resizable side panel on the right (large screens).
// Phones and tablets get two tabs instead.
export default function SplitLayout({
  main,
  renderSide,
  mainLabel = "Note",
  storageKey = "cognify-ai-panel",
  mobileTabs = true,
  showSideOnMobile = false,
}: {
  main: React.ReactNode;
  renderSide: (onClose: () => void) => React.ReactNode;
  mainLabel?: string;
  storageKey?: string;
  mobileTabs?: boolean;        // false: the page makes its own phone tabs
  showSideOnMobile?: boolean;  // with mobileTabs false: show the panel on phones
}) {
  const [open, setOpen] = useState(true);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const [dragging, setDragging] = useState(false);
  const [mobileView, setMobileView] = useState<"main" | "side">("main");
  const rowRef = useRef<HTMLDivElement>(null);
  const widthRef = useRef(DEFAULT_WIDTH);

  const save = (o: boolean, w: number) => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ open: o, width: w }));
    } catch {
      // storage can be blocked; the panel then just resets next time
    }
  };

  const applyWidth = (raw: number) => {
    const rowW = rowRef.current?.clientWidth ?? 1200;
    const max = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, rowW * 0.6));
    const next = Math.round(Math.min(max, Math.max(MIN_WIDTH, raw)));
    widthRef.current = next;
    setWidth(next);
  };

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "null");
      if (saved && typeof saved === "object") {
        if (typeof saved.open === "boolean") setOpen(saved.open);
        if (typeof saved.width === "number") applyWidth(saved.width);
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const closePanel = () => {
    setOpen(false);
    save(false, widthRef.current);
  };
  const openPanel = () => {
    setOpen(true);
    save(true, widthRef.current);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
  };
  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !rowRef.current) return;
    const rect = rowRef.current.getBoundingClientRect();
    applyWidth(rect.right - e.clientX - 8); // 8 = half of the drag handle
  };
  const endDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // already released
    }
    setDragging(false);
    save(true, widthRef.current);
  };
  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      applyWidth(widthRef.current + (e.key === "ArrowLeft" ? 24 : -24));
      save(true, widthRef.current);
    }
  };
  const resetWidth = () => {
    applyWidth(DEFAULT_WIDTH);
    save(true, widthRef.current);
  };

  return (
    <div>
      {/* phones and tablets: two tabs */}
      <div role="tablist" aria-label={`${mainLabel} and Ask AI`} className={`mb-4 ${mobileTabs ? "flex" : "hidden"} gap-1 rounded-lg bg-line p-1 lg:hidden`}>
        {(["main", "side"] as const).map((v) => (
          <button
            key={v}
            role="tab"
            aria-selected={mobileView === v}
            onClick={() => setMobileView(v)}
            className={`min-h-10 flex-1 rounded-md text-sm font-semibold transition-colors duration-150 ${
              mobileView === v ? "bg-surface text-ink shadow-card" : "text-muted hover:text-ink"
            }`}
          >
            {v === "main" ? mainLabel : "Ask AI"}
          </button>
        ))}
      </div>

      <div ref={rowRef} className={`lg:flex lg:items-start ${dragging ? "select-none" : ""}`}>
        <div className={`min-w-0 lg:block lg:flex-1 ${mobileTabs && mobileView === "side" ? "hidden" : ""}`}>{main}</div>

        {open && (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize Ask AI panel"
            aria-valuenow={width}
            aria-valuemin={MIN_WIDTH}
            aria-valuemax={MAX_WIDTH}
            tabIndex={0}
            title="Drag to resize. Double-click to reset."
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={onKeyDown}
            onDoubleClick={resetWidth}
            className="group hidden w-4 shrink-0 cursor-col-resize touch-none justify-center self-stretch outline-none lg:flex"
          >
            <div className="sticky top-20 flex h-[calc(100vh-7rem)] items-center">
              <div
                className={`h-12 w-1.5 rounded-full transition-colors duration-150 ${
                  dragging ? "bg-accent" : "bg-line-strong group-hover:bg-accent group-focus-visible:bg-accent"
                }`}
              />
            </div>
          </div>
        )}

        <aside
          style={{ "--ai-w": `${width}px` } as React.CSSProperties}
          className={`${mobileTabs ? "" : "mt-4"} w-full lg:mt-0 ${(mobileTabs ? mobileView === "side" : showSideOnMobile) ? "" : "hidden"} ${
            open ? "lg:block" : "lg:hidden"
          } lg:sticky lg:top-20 lg:w-[var(--ai-w)] lg:max-w-[60%] lg:shrink-0`}
        >
          {renderSide(closePanel)}
        </aside>

        {!open && (
          <div className="hidden lg:sticky lg:top-20 lg:ml-4 lg:block lg:shrink-0">
            <button onClick={openPanel} className={secondaryBtn}>Ask AI</button>
          </div>
        )}
      </div>
    </div>
  );
}