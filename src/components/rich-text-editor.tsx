import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic, List, Redo2, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";

const extensions = [
  StarterKit.configure({
    blockquote: false,
    code: false,
    codeBlock: false,
    heading: false,
    horizontalRule: false,
    link: false,
  }),
  TextStyle,
  Color,
  FontSize,
];

function prepareContent(value: string) {
  const template = document.createElement("template");
  template.innerHTML = value;

  // Tiptap reads inline color and font size from text-style spans.
  for (const element of template.content.querySelectorAll<HTMLElement>("strong[style], em[style], b[style], i[style]")) {
    const span = document.createElement("span");
    span.style.color = element.style.color;
    span.style.fontSize = element.style.fontSize;
    element.replaceWith(span);
    span.append(element);
  }

  return template.innerHTML;
}

type RichTextEditorProps = {
  value: string;
  editable: boolean;
  disabled: boolean;
  label: string;
  onChange: (value: string) => void;
};

export default function RichTextEditor({
  value,
  editable,
  disabled,
  label,
  onChange,
}: RichTextEditorProps) {
  const [content] = useState(() => prepareContent(value));
  const editor = useEditor({
    extensions,
    content,
    editable: editable && !disabled,
    editorProps: {
      attributes: {
        "aria-label": label,
        "aria-multiline": "true",
        role: "textbox",
        class: "min-h-[calc(var(--spacing)*24-2px)] break-words px-3.5 py-2.5 text-sm leading-relaxed outline-none [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5 [&_p+p]:mt-2",
      },
    },
    onUpdate: ({ editor }) =>
      onChange(editor.getText().trim() ? editor.getHTML() : ""),
  });

  useEffect(() => {
    editor?.setEditable(editable && !disabled, false);
  }, [editor, editable, disabled]);

  const formatting = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive("bold"),
      italic: editor?.isActive("italic"),
      list: editor?.isActive("bulletList"),
      undo: editor?.can().undo(),
      redo: editor?.can().redo(),
    }),
  });

  if (!editor) return null;

  const tools = [
    { label: "Tebal", Icon: Bold, pressed: formatting?.bold, run: () => editor.chain().focus().toggleBold().run() },
    { label: "Miring", Icon: Italic, pressed: formatting?.italic, run: () => editor.chain().focus().toggleItalic().run() },
    { label: "Daftar", Icon: List, pressed: formatting?.list, run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Urungkan", Icon: Undo2, unavailable: !formatting?.undo, run: () => editor.chain().focus().undo().run() },
    { label: "Ulangi", Icon: Redo2, unavailable: !formatting?.redo, run: () => editor.chain().focus().redo().run() },
  ];

  return (
    <div className={cn(
      "min-h-24 overflow-hidden rounded-xl border border-slate-200 text-slate-800 transition-all duration-200 dark:border-slate-700 dark:text-slate-100",
      !editable && "bg-slate-50 dark:bg-slate-950",
      editable && !disabled && "bg-white focus-within:border-primer-40 focus-within:ring-4 focus-within:ring-primer-40/10 dark:bg-slate-900",
      disabled && "cursor-not-allowed bg-slate-100 text-slate-500 dark:bg-slate-800/50 dark:text-slate-500",
    )}>
      {editable && (
        <div role="group" aria-label="Format teks" className="flex flex-wrap gap-1 border-b border-slate-200 px-2 py-1.5 dark:border-slate-700">
          {tools.map(({ label, Icon, pressed, unavailable, run }) => (
            <Button
              key={label}
              type="button"
              variant="ghost"
              size="icon"
              aria-label={label}
              aria-pressed={pressed}
              title={label}
              disabled={disabled || unavailable}
              className="size-8 rounded-md aria-pressed:bg-emerald-100 aria-pressed:text-emerald-800 dark:aria-pressed:bg-emerald-900 dark:aria-pressed:text-emerald-100"
              onClick={run}
            >
              <Icon className="size-4" aria-hidden="true" />
            </Button>
          ))}
        </div>
      )}
      {editable || value ? (
        <EditorContent editor={editor} />
      ) : (
        <p className="px-3.5 py-2.5 text-sm text-slate-500">Belum ada isi.</p>
      )}
    </div>
  );
}
