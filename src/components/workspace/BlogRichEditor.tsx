"use client";

import { useCallback, useEffect, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import CharacterCount from "@tiptap/extension-character-count";
import { TableKit } from "@tiptap/extension-table";

type Props = {
  name?: string;
  initialHtml?: string;
  onUploadImage?: () => Promise<string | null>;
};

function ToolbarBtn({
  onClick,
  active,
  disabled,
  title,
  children,
}: {
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={onClick}
      className={`ws-editor-btn${active ? " is-active" : ""}`}
    >
      {children}
    </button>
  );
}

export function BlogRichEditor({ name = "body_html", initialHtml = "", onUploadImage }: Props) {
  const [mode, setMode] = useState<"visual" | "html">("visual");
  const [htmlSource, setHtmlSource] = useState(initialHtml);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { rel: "noopener noreferrer" },
      }),
      Image.configure({ allowBase64: false }),
      TableKit.configure({
        table: { resizable: false },
      }),
      Placeholder.configure({ placeholder: "Start writing your article…" }),
      CharacterCount,
    ],
    content: initialHtml || "",
    editorProps: {
      attributes: {
        class: "ws-editor-prose",
      },
    },
    onUpdate: ({ editor: ed }) => {
      setHtmlSource(ed.getHTML());
    },
  });

  useEffect(() => {
    if (editor) setHtmlSource(editor.getHTML());
  }, [editor]);

  const syncFromSource = useCallback(() => {
    if (!editor) return;
    editor.commands.setContent(htmlSource || "", { emitUpdate: true });
  }, [editor, htmlSource]);

  const setLink = () => {
    if (!editor) return;
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link URL", prev || "https://");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  const addImage = async () => {
    if (!editor) return;
    let url: string | null = null;
    if (onUploadImage) {
      url = await onUploadImage();
    }
    if (!url) {
      url = window.prompt("Image URL", "/uploads/");
    }
    if (!url) return;
    const alt = window.prompt("Image alt text", "");
    if (alt === null) return;
    editor.chain().focus().setImage({ src: url, alt: alt.trim() }).run();
  };

  if (!editor) {
    return (
      <div className="ws-editor ws-post-canvas-editor">
        <input type="hidden" name={name} defaultValue={initialHtml} />
        <p className="ws-muted">Loading editor…</p>
      </div>
    );
  }

  const words = editor.storage.characterCount?.words?.() ?? 0;
  const inTable = editor.isActive("table");

  return (
    <div className="ws-editor ws-post-canvas-editor">
      <input type="hidden" name={name} value={htmlSource} readOnly />
      <div className="ws-editor-toolbar">
        <div className="ws-editor-toolbar-group">
          <ToolbarBtn title="Undo" onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()}>
            Undo
          </ToolbarBtn>
          <ToolbarBtn title="Redo" onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()}>
            Redo
          </ToolbarBtn>
        </div>
        <div className="ws-editor-toolbar-group">
          <ToolbarBtn
            title="Heading 2"
            onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            active={editor.isActive("heading", { level: 2 })}
          >
            H2
          </ToolbarBtn>
          <ToolbarBtn
            title="Heading 3"
            onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
            active={editor.isActive("heading", { level: 3 })}
          >
            H3
          </ToolbarBtn>
        </div>
        <div className="ws-editor-toolbar-group">
          <ToolbarBtn title="Bold" onClick={() => editor.chain().focus().toggleBold().run()} active={editor.isActive("bold")}>
            <strong>B</strong>
          </ToolbarBtn>
          <ToolbarBtn
            title="Italic"
            onClick={() => editor.chain().focus().toggleItalic().run()}
            active={editor.isActive("italic")}
          >
            <em>I</em>
          </ToolbarBtn>
          <ToolbarBtn
            title="Underline"
            onClick={() => editor.chain().focus().toggleUnderline().run()}
            active={editor.isActive("underline")}
          >
            <span style={{ textDecoration: "underline" }}>U</span>
          </ToolbarBtn>
        </div>
        <div className="ws-editor-toolbar-group">
          <ToolbarBtn
            title="Bullet list"
            onClick={() => editor.chain().focus().toggleBulletList().run()}
            active={editor.isActive("bulletList")}
          >
            List
          </ToolbarBtn>
          <ToolbarBtn
            title="Numbered list"
            onClick={() => editor.chain().focus().toggleOrderedList().run()}
            active={editor.isActive("orderedList")}
          >
            1. List
          </ToolbarBtn>
          <ToolbarBtn
            title="Quote"
            onClick={() => editor.chain().focus().toggleBlockquote().run()}
            active={editor.isActive("blockquote")}
          >
            Quote
          </ToolbarBtn>
        </div>
        <div className="ws-editor-toolbar-group">
          <ToolbarBtn title="Link" onClick={setLink} active={editor.isActive("link")}>
            Link
          </ToolbarBtn>
          <ToolbarBtn title="Insert image" onClick={() => void addImage()}>
            Image
          </ToolbarBtn>
        </div>
        <div className="ws-editor-toolbar-group">
          <ToolbarBtn
            title="Insert table"
            onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()}
            active={inTable}
          >
            Table
          </ToolbarBtn>
          <ToolbarBtn title="Add row" onClick={() => editor.chain().focus().addRowAfter().run()} disabled={!inTable}>
            + Row
          </ToolbarBtn>
          <ToolbarBtn title="Delete row" onClick={() => editor.chain().focus().deleteRow().run()} disabled={!inTable}>
            − Row
          </ToolbarBtn>
          <ToolbarBtn title="Add column" onClick={() => editor.chain().focus().addColumnAfter().run()} disabled={!inTable}>
            + Col
          </ToolbarBtn>
          <ToolbarBtn title="Delete column" onClick={() => editor.chain().focus().deleteColumn().run()} disabled={!inTable}>
            − Col
          </ToolbarBtn>
          <ToolbarBtn title="Delete table" onClick={() => editor.chain().focus().deleteTable().run()} disabled={!inTable}>
            Delete table
          </ToolbarBtn>
        </div>
        <div className="ws-editor-toolbar-group ws-editor-modes">
          <ToolbarBtn
            title="Visual editor"
            active={mode === "visual"}
            onClick={() => {
              if (mode === "html") syncFromSource();
              setMode("visual");
            }}
          >
            Visual
          </ToolbarBtn>
          <ToolbarBtn
            title="HTML source"
            active={mode === "html"}
            onClick={() => {
              setHtmlSource(editor.getHTML());
              setMode("html");
            }}
          >
            HTML
          </ToolbarBtn>
        </div>
      </div>

      {mode === "visual" ? (
        <EditorContent editor={editor} />
      ) : (
        <textarea
          className="ws-editor-html"
          value={htmlSource}
          onChange={(e) => {
            setHtmlSource(e.target.value);
          }}
          rows={18}
        />
      )}

      <div className="ws-editor-footer">
        <span>{words} words</span>
      </div>
    </div>
  );
}
