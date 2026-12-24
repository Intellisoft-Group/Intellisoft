"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ConfirmSubmitButton } from "@/components/workspace/ConfirmSubmitButton";

export type PeopleReorderRow = {
  key: string;
  sourceIndex: number;
  name: string;
  detail: string;
  initials: string;
  portrait: string;
  editHref: string;
  removeMessage: string;
};

function portraitSrc(path: string) {
  if (!path) return "";
  if (path.startsWith("http") || path.startsWith("/")) return path;
  return `/${path.replace(/^\//, "")}`;
}

function moveRow(rows: PeopleReorderRow[], from: number, to: number) {
  if (from === to || from < 0 || to < 0 || from >= rows.length || to >= rows.length) {
    return rows;
  }
  const next = [...rows];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function orderKey(rows: PeopleReorderRow[]) {
  return rows.map((row) => row.sourceIndex).join(",");
}

function isRedirectError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    String((error as { digest?: unknown }).digest).startsWith("NEXT_REDIRECT")
  );
}

function isInteractiveTarget(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest("a, form, .ws-people-actions"));
}

export function PeopleReorderList({
  rows: initialRows,
  emptyMessage,
  removeAction,
  reorderAction,
}: {
  rows: PeopleReorderRow[];
  emptyMessage: string;
  removeAction: (formData: FormData) => void | Promise<void>;
  reorderAction: (formData: FormData) => void | Promise<void>;
}) {
  const [rows, setRows] = useState(initialRows);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const rowsRef = useRef(rows);
  const initialRowsRef = useRef(initialRows);
  const reorderActionRef = useRef(reorderAction);
  const dragKeyRef = useRef<string | null>(null);
  const startOrderRef = useRef("");
  const startYRef = useRef(0);
  const movedRef = useRef(false);
  const dropIndexRef = useRef<number | null>(null);
  const savingRef = useRef(false);
  const signature = initialRows.map((row) => `${row.sourceIndex}:${row.name}`).join("|");

  rowsRef.current = rows;
  initialRowsRef.current = initialRows;
  reorderActionRef.current = reorderAction;

  useEffect(() => {
    setRows(initialRows);
  }, [signature]);

  function indexFromPoint(clientY: number) {
    const items = [...(listRef.current?.querySelectorAll<HTMLElement>("[data-people-key]") || [])];
    if (!items.length) return -1;
    for (let index = 0; index < items.length; index += 1) {
      const rect = items[index].getBoundingClientRect();
      if (clientY < rect.top + rect.height / 2) return index;
    }
    return items.length - 1;
  }

  function beginDrag(key: string, clientY: number) {
    if (savingRef.current || dragKeyRef.current === key) return;
    dragKeyRef.current = key;
    startOrderRef.current = orderKey(rowsRef.current);
    startYRef.current = clientY;
    movedRef.current = false;
    dropIndexRef.current = rowsRef.current.findIndex((row) => row.key === key);
    setDraggingKey(key);
    setOverKey(key);
  }

  function updateDrag(clientY: number) {
    const key = dragKeyRef.current;
    if (!key) return;
    if (Math.abs(clientY - startYRef.current) > 4) movedRef.current = true;
    if (!movedRef.current) return;

    const to = indexFromPoint(clientY);
    if (to < 0) return;
    dropIndexRef.current = to;
    setOverKey(rowsRef.current[to]?.key || null);
  }

  async function saveOrder(next: PeopleReorderRow[]) {
    savingRef.current = true;
    setSaving(true);
    const formData = new FormData();
    formData.set("order", orderKey(next));
    try {
      await reorderActionRef.current(formData);
    } catch (error) {
      if (isRedirectError(error)) throw error;
      setRows(initialRowsRef.current);
      rowsRef.current = initialRowsRef.current;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  async function finishDrag() {
    const key = dragKeyRef.current;
    const to = dropIndexRef.current;
    dragKeyRef.current = null;
    dropIndexRef.current = null;
    setDraggingKey(null);
    setOverKey(null);
    if (!key || savingRef.current) return;

    const from = rowsRef.current.findIndex((row) => row.key === key);
    if (!movedRef.current || from < 0 || to == null || from === to) {
      setRows(initialRowsRef.current);
      rowsRef.current = initialRowsRef.current;
      return;
    }
    const next = moveRow(rowsRef.current, from, to);
    rowsRef.current = next;
    setRows(next);
    await saveOrder(next);
  }

  async function moveByKeyboard(key: string, direction: -1 | 1) {
    if (savingRef.current) return;
    const from = rowsRef.current.findIndex((row) => row.key === key);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= rowsRef.current.length) return;
    const next = moveRow(rowsRef.current, from, to);
    rowsRef.current = next;
    setRows(next);
    await saveOrder(next);
  }

  useEffect(() => {
    function onMove(event: PointerEvent) {
      if (!dragKeyRef.current) return;
      updateDrag(event.clientY);
    }
    function onUp() {
      if (!dragKeyRef.current) return;
      void finishDrag();
    }
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  if (rows.length === 0) {
    return <p className="ws-empty">{emptyMessage}</p>;
  }

  return (
    <ul className={`ws-people-list${draggingKey ? " is-reordering" : ""}`} ref={listRef}>
      {rows.map((row) => {
        const src = portraitSrc(row.portrait);
        return (
          <li
            key={row.key}
            className={`ws-people-row${draggingKey === row.key ? " is-dragging" : ""}${
              overKey === row.key && draggingKey !== row.key ? " is-drop-target" : ""
            }`}
            data-people-key={row.key}
            draggable={!saving}
            onDragStart={(event) => {
              if (isInteractiveTarget(event.target) || saving) {
                event.preventDefault();
                return;
              }
              event.dataTransfer.effectAllowed = "move";
              event.dataTransfer.setData("text/plain", row.key);
              beginDrag(row.key, event.clientY);
              movedRef.current = true;
            }}
            onDragOver={(event) => {
              if (!dragKeyRef.current) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = "move";
              updateDrag(event.clientY);
            }}
            onDrop={(event) => {
              event.preventDefault();
              void finishDrag();
            }}
            onDragEnd={() => {
              if (dragKeyRef.current) void finishDrag();
            }}
            onPointerDown={(event) => {
              if (event.button !== 0 || saving || isInteractiveTarget(event.target)) return;
              beginDrag(row.key, event.clientY);
            }}
          >
            <button
              type="button"
              className="ws-people-handle"
              disabled={saving}
              aria-label={`Reorder ${row.name}`}
              title="Drag to change placement"
              onKeyDown={(event) => {
                if (event.key === "ArrowUp") {
                  event.preventDefault();
                  void moveByKeyboard(row.key, -1);
                }
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  void moveByKeyboard(row.key, 1);
                }
              }}
            >
              <span />
              <span />
              <span />
            </button>
            <div className="ws-people-main">
              {src ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={src} alt="" className="ws-people-avatar" draggable={false} />
              ) : (
                <div className="ws-people-avatar ws-people-avatar-empty">
                  {(row.initials || "?").slice(0, 2)}
                </div>
              )}
              <div className="ws-people-copy">
                <div className="ws-people-name">{row.name}</div>
                <div className="ws-muted">{row.detail}</div>
              </div>
            </div>
            <div className="ws-people-actions">
              <Link href={row.editHref} className="btn btn-secondary">
                Edit
              </Link>
              <form action={removeAction}>
                <input type="hidden" name="index" value={row.sourceIndex} />
                <ConfirmSubmitButton className="ws-link-btn" message={row.removeMessage}>
                  Remove
                </ConfirmSubmitButton>
              </form>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
