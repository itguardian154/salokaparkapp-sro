import { lazy, Suspense, useMemo } from "react";
import { FieldTitle } from "@/components/ui/field";

const RichTextEditor = lazy(() => import("@/components/rich-text-editor"));
const RichTextPreview = lazy(() => import("@/components/rich-text-editor").then(({ RichTextPreview }) => ({
    default: RichTextPreview,
})));

const isRichText = (value: string) => /^\s*<(?:p|ol|ul)(?=[\s>])/i.test(value);

function toEditorHtml(value: string) {
    if (!value || isRichText(value)) return value;

    const escape = document.createElement("span");
    return value.split(/\r\n?|\n/).map((line) => {
        escape.textContent = line;
        return `<p>${escape.innerHTML}</p>`;
    }).join("");
}

type DescriptionEditorProps = {
    label: string;
    value?: string | null;
    placeholder?: string;
    disabled: boolean;
    onChange: (value: string) => void;
};

export function EventOrderDescriptionEditor({ label, value, placeholder, disabled, onChange }: DescriptionEditorProps) {
    const html = useMemo(() => toEditorHtml(value ?? ""), [value]);

    return (
        <>
            <FieldTitle>{label}</FieldTitle>
            <Suspense fallback={<div role="status" className="min-h-24 rounded-xl border px-4 py-3 text-sm text-muted-foreground">Memuat editor...</div>}>
                <RichTextEditor
                    value={html}
                    label={label}
                    placeholder={placeholder}
                    disabled={disabled}
                    extendedFormatting
                    onChange={onChange}
                />
            </Suspense>
        </>
    );
}

export function EventOrderDescription({ value }: { value?: string | null }) {
    return (
        <div className="wrap-break-word font-normal">
            {value && isRichText(value) ? (
                <Suspense fallback={<div role="status">Memuat deskripsi...</div>}>
                    <RichTextPreview value={value} />
                </Suspense>
            ) : (
                <div className="whitespace-pre-wrap">{value?.trim() ? value : "-"}</div>
            )}
        </div>
    );
}
