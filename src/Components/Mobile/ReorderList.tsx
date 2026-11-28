import "./ReorderList.css";
import { useEffect, useRef, useState } from "react";
import { GripVertical } from "lucide-react";

// A list whose rows are moved by dragging their handle. Each time the finger
// crosses into another row, the item is swapped one step through onMove.
function ReorderList<T>({ items, keyOf, rowClass, renderContent, onMove, onDone }: {
  items: T[];
  keyOf: (item: T) => string;
  rowClass: string;
  renderContent: (item: T) => React.ReactNode;
  onMove: (item: T, direction: "up" | "down") => void;
  onDone: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef(new Map<string, HTMLDivElement>());
  const [dragKey, setDragKey] = useState<string | null>(null);
  const pendingRef = useRef(false);   // a swap was requested but not rendered yet

  const latest = useRef({ items, onMove });
  latest.current = { items, onMove };

  // the list re-rendered with the new order: the next swap may happen
  useEffect(() => {
    pendingRef.current = false;
  }, [items]);

  function start(e: React.PointerEvent, key: string) {
    e.preventDefault();
    // the container is never moved in the DOM, so it keeps receiving the finger's events
    containerRef.current?.setPointerCapture(e.pointerId);
    setDragKey(key);
  }

  function end(e: React.PointerEvent) {
    if (dragKey === null) return;
    try { containerRef.current?.releasePointerCapture(e.pointerId); } catch {}
    setDragKey(null);
  }

  function move(e: React.PointerEvent) {
    if (dragKey === null) return;

    // scroll when the finger is near the top or bottom edge of the visible area
    const scroller = containerRef.current?.closest(".m_content") as HTMLElement | null;
    if (scroller) {
      const r = scroller.getBoundingClientRect();
      if (e.clientY < r.top + 60) scroller.scrollTop -= 12;
      else if (e.clientY > r.bottom - 60) scroller.scrollTop += 12;
    }

    if (pendingRef.current) return;
    const { items: list, onMove: moveItem } = latest.current;
    const current = list.findIndex(i => keyOf(i) === dragKey);
    if (current === -1) return;

    // the row under the finger (above the first = first, below the last = last)
    let target = list.length - 1;
    for (let i = 0; i < list.length; i++) {
      const el = rowRefs.current.get(keyOf(list[i]));
      if (el && e.clientY < el.getBoundingClientRect().bottom) {
        target = i;
        break;
      }
    }
    if (target === current) return;

    pendingRef.current = true;
    moveItem(list[current], target > current ? "down" : "up");
  }

  return (
    <div>
      <div className="m_reorder_bar">
        <span>Drag the handles to reorder</span>
        <button className="app_button" onClick={onDone}>Done</button>
      </div>
      <div ref={containerRef} onPointerMove={move} onPointerUp={end} onPointerCancel={end}>
        {items.map(item => {
          const key = keyOf(item);
          return (
            <div
              key={key}
              ref={(el) => { if (el) rowRefs.current.set(key, el); else rowRefs.current.delete(key); }}
              className={`${rowClass} m_row ${dragKey === key ? "m_row_dragging" : ""}`}
            >
              {renderContent(item)}
              <button
                className="m_kebab m_drag_handle"
                aria-label="Drag to reorder"
                onPointerDown={(e) => start(e, key)}
              >
                <GripVertical size={22} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export { ReorderList };