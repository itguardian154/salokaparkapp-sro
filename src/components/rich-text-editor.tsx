import { EditorContent, getSchema, useEditor, useEditorState } from "@tiptap/react";
import { Color, FontSize, TextStyle } from "@tiptap/extension-text-style";
import { DOMParser, DOMSerializer } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import { Baseline, Bold, Italic, List, ListOrdered, Redo2, Underline, Undo2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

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

const schema = getSchema(extensions);
const contentClasses = "wrap-break-word text-sm leading-relaxed [&_ol]:list-decimal [&_ol]:ps-5 [&_ul]:list-disc [&_ul]:ps-5 [&_p+p]:mt-2";

const textColors = [
  { label: "Otomatis", value: "" },
  { label: "Hitam", value: "#000000" },
  { label: "Abu-abu", value: "#64748b" },
  { label: "Merah", value: "#dc2626" },
  { label: "Jingga", value: "#ea580c" },
  { label: "Kuning", value: "#ca8a04" },
  { label: "Hijau", value: "#16a34a" },
  { label: "Biru", value: "#2563eb" },
  { label: "Ungu", value: "#9333ea" },
  { label: "Merah muda", value: "#db2777" },
  { label: "Putih", value: "#ffffff" },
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
  editable?: boolean;
  disabled?: boolean;
  label: string;
  placeholder?: string;
  extendedFormatting?: boolean;
  onChange: (value: string) => void;
};

export default function RichTextEditor({
  value,
  editable = true,
  disabled = false,
  label,
  placeholder,
  extendedFormatting = false,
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
        ...(placeholder && { "aria-placeholder": placeholder }),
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

  useEffect(() => {
    if (!editor || editor.isDestroyed || !editor.schema) return;

    if (value === editor.getHTML() || (!value && editor.isEmpty)) {
      return;
    }

    editor.commands.setContent(prepareContent(value), {
      emitUpdate: false,
    });
  }, [editor, value]);

  const formatting = useEditorState({
    editor,
    selector: ({ editor }) => ({
      bold: editor?.isActive("bold"),
      italic: editor?.isActive("italic"),
      underline: editor?.isActive("underline"),
      color: (editor?.getAttributes("textStyle").color as string | null | undefined) ?? "",
      bulletList: editor?.isActive("bulletList"),
      orderedList: editor?.isActive("orderedList"),
      empty: editor?.isEmpty,
      undo: editor?.can().undo(),
      redo: editor?.can().redo(),
    }),
  });

  if (!editor) return null;

  const tools = [
    { label: "Tebal", Icon: Bold, pressed: formatting?.bold, run: () => editor.chain().focus().toggleBold().run() },
    { label: "Miring", Icon: Italic, pressed: formatting?.italic, run: () => editor.chain().focus().toggleItalic().run() },
    { label: "Garis Bawah", Icon: Underline, pressed: formatting?.underline, run: () => editor.chain().focus().toggleUnderline().run(), extended: true },
    { label: "Daftar Bullet", Icon: List, pressed: formatting?.bulletList, run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Daftar Bernomor", Icon: ListOrdered, pressed: formatting?.orderedList, run: () => editor.chain().focus().toggleOrderedList().run(), extended: true },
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
          {tools.filter((tool) => extendedFormatting || !tool.extended).map(({ label, Icon, pressed, unavailable, run }) => (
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
              onMouseDown={(event) => event.preventDefault()}
              onClick={run}
            >
              <Icon className="size-4" aria-hidden="true" />
            </Button>
          ))}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              render={<Button type="button" variant="ghost" size="icon" className="size-8 rounded-md" />}
              aria-label="Warna teks"
              title="Warna teks"
              disabled={disabled}
            >
              <span className="relative" aria-hidden="true">
                <Baseline className="size-4" />
                <span className="absolute inset-x-0 -bottom-0.5 h-1 rounded-sm border border-slate-400/50" style={{ backgroundColor: formatting?.color || "currentColor" }} />
              </span>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-40" positionerClassName="z-100000" finalFocus={false}>
              <DropdownMenuRadioGroup value={formatting?.color ?? ""}>
                {textColors.map(({ label, value }) => (
                  <DropdownMenuRadioItem
                    key={label}
                    value={value}
                    closeOnClick
                    onClick={() => {
                      const chain = editor.chain().focus();
                      if (value) {
                        chain.setColor(value).run();
                      } else {
                        chain.unsetColor().run();
                      }
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="size-4 rounded border border-slate-300 dark:border-slate-600"
                      style={{ backgroundColor: value || "currentColor" }}
                    />
                    {label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      )}
      {editable || value ? (
        <div className="relative">
          {editable && placeholder && formatting?.empty && (
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-4 top-3 text-sm leading-relaxed text-muted-foreground">
              {placeholder}
            </span>
          )}
          <EditorContent editor={editor} />
        </div>
      ) : (
        <p className="px-3.5 py-2.5 text-sm text-slate-500">Belum ada isi.</p>
      )}
    </div>
  );
}

export function RichTextPreview({ value }: { value: string }) {
  const html = useMemo(() => {
    const template = document.createElement("template");
    template.innerHTML = value;

    // The editor schema drops unsupported elements and attributes from saved HTML.
    const content = DOMParser.fromSchema(schema).parse(template.content);
    const output = document.createElement("div");
    output.append(DOMSerializer.fromSchema(schema).serializeFragment(content.content));
    return output.innerHTML;
  }, [value]);

  return <div className={contentClasses} dangerouslySetInnerHTML={{ __html: html }} />;
}
