import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import { useEffect } from "react";
import {
  Bold,
  Italic,
  Strikethrough,
  List,
  ListOrdered,
  Heading2,
  Heading3,
  Quote,
  Link as LinkIcon,
  Undo2,
  Redo2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  className?: string;
}

export function RichTextEditor({ value, onChange, placeholder, className }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
      }),
      Placeholder.configure({ placeholder: placeholder ?? "Ajouter une description (optionnel)" }),
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class: "prose-tiptap focus:outline-none min-h-[100px] px-3 py-2 text-foreground/80",
      },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      // Treat empty paragraph as empty string
      const isEmpty = editor.state.doc.textContent.trim() === "";
      onChange(isEmpty ? "" : html);
    },
  });

  // Sync external value updates (e.g. on initial form load)
  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    if ((value || "") !== current && (value || "") !== "<p></p>") {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [editor, value]);

  if (!editor) return null;

  const btnCls = (active: boolean) =>
    cn(
      "size-7 inline-flex items-center justify-center rounded text-foreground/60 hover:bg-surface hover:text-foreground transition-colors",
      active && "bg-accent/10 text-accent",
    );

  function setLink() {
    if (!editor) return;
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("URL du lien", prev ?? "https://");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }

  return (
    <div className={cn("rounded-lg border border-border bg-white", className)}>
      <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-border">
        <button
          type="button"
          className={btnCls(editor.isActive("bold"))}
          onClick={() => editor.chain().focus().toggleBold().run()}
          aria-label="Gras"
        >
          <Bold className="size-3.5" />
        </button>
        <button
          type="button"
          className={btnCls(editor.isActive("italic"))}
          onClick={() => editor.chain().focus().toggleItalic().run()}
          aria-label="Italique"
        >
          <Italic className="size-3.5" />
        </button>
        <button
          type="button"
          className={btnCls(editor.isActive("strike"))}
          onClick={() => editor.chain().focus().toggleStrike().run()}
          aria-label="Barré"
        >
          <Strikethrough className="size-3.5" />
        </button>
        <span className="mx-1 h-4 w-px bg-border" />
        <button
          type="button"
          className={btnCls(editor.isActive("heading", { level: 2 }))}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          aria-label="Titre 2"
        >
          <Heading2 className="size-3.5" />
        </button>
        <button
          type="button"
          className={btnCls(editor.isActive("heading", { level: 3 }))}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          aria-label="Titre 3"
        >
          <Heading3 className="size-3.5" />
        </button>
        <span className="mx-1 h-4 w-px bg-border" />
        <button
          type="button"
          className={btnCls(editor.isActive("bulletList"))}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          aria-label="Liste"
        >
          <List className="size-3.5" />
        </button>
        <button
          type="button"
          className={btnCls(editor.isActive("orderedList"))}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          aria-label="Liste numérotée"
        >
          <ListOrdered className="size-3.5" />
        </button>
        <button
          type="button"
          className={btnCls(editor.isActive("blockquote"))}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          aria-label="Citation"
        >
          <Quote className="size-3.5" />
        </button>
        <span className="mx-1 h-4 w-px bg-border" />
        <button
          type="button"
          className={btnCls(editor.isActive("link"))}
          onClick={setLink}
          aria-label="Lien"
        >
          <LinkIcon className="size-3.5" />
        </button>
        <span className="mx-1 h-4 w-px bg-border" />
        <button
          type="button"
          className={btnCls(false)}
          onClick={() => editor.chain().focus().undo().run()}
          aria-label="Annuler"
        >
          <Undo2 className="size-3.5" />
        </button>
        <button
          type="button"
          className={btnCls(false)}
          onClick={() => editor.chain().focus().redo().run()}
          aria-label="Rétablir"
        >
          <Redo2 className="size-3.5" />
        </button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
