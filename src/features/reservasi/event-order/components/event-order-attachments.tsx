import { useRef } from "react";
import { FaFilePdf, FaUpload, FaXmark } from "react-icons/fa6";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { EventOrderFile } from "../hooks/use-event-order-attachments";
import type { EventOrderAttachment } from "../../types/reservasi";

type EventOrderAttachmentsProps = {
    files: EventOrderFile[];
    dragging: boolean;
    onDraggingChange: (value: boolean) => void;
    onAdd: (files: FileList) => void;
    onRemove: (file: File) => void;
    disabled?: boolean;
    savedFiles?: (string | File | EventOrderAttachment)[];
};

const formatFileSize = (size: number) =>
    size >= 1024 * 1024
        ? `${(size / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(size / 1024))} KB`;

export default function EventOrderAttachments({
    files, dragging, onDraggingChange, onAdd, onRemove, disabled = false, savedFiles = [],
}: EventOrderAttachmentsProps) {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const attachments = [
        ...files.map(({ file, previewUrl }) => ({
            key: `${file.name}-${file.size}-${file.lastModified}`,
            name: file.name,
            size: file.size,
            previewUrl,
            file,
        })),
        ...savedFiles
            .filter((attachment) => !(attachment instanceof File))
            .map((attachment, index) => ({
                key: `saved-${index}`,
                name: typeof attachment === "string"
                    ? attachment.split(/[?#]/, 1)[0]?.split("/").pop() || "Lampiran"
                    : attachment.name,
                size: typeof attachment === "string" ? undefined : attachment.size,
                previewUrl: undefined,
                file: undefined,
            })),
    ];

    return (
        <Field className="mt-5">
            <FieldLabel>Referensi / Lampiran</FieldLabel>

            <Input
                ref={fileInputRef}
                type="file"
                disabled={disabled}
                accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                className="sr-only"
                onChange={(event) => {
                    if (event.target.files) {
                        onAdd(event.target.files);
                    }

                    event.target.value = "";
                }}
            />

            <button
                type="button"
                disabled={disabled}
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(event) => {
                    event.preventDefault();
                    if (!disabled) onDraggingChange(true);
                }}
                onDragLeave={() => onDraggingChange(false)}
                onDrop={(event) => {
                    event.preventDefault();
                    if (disabled) return;
                    onDraggingChange(false);
                    onAdd(event.dataTransfer.files);
                }}
                className={`flex min-h-20 w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed px-4 py-3 text-center disabled:cursor-not-allowed disabled:opacity-60 ${
                    dragging
                        ? "border-blue-500 bg-blue-50"
                        : "border-blue-200 hover:bg-blue-50/50 dark:border-slate-600"
                }`}
            >
                <FaUpload className="text-lg text-blue-600" />
                <span className="text-sm font-medium">
                    Drag & drop file di sini
                </span>
                <span className="text-xs text-slate-500">
                    PDF, JPG, JPEG, PNG (Maksimal 5 MB)
                </span>
            </button>

            {attachments.map(({ key, name, size, file, previewUrl }) => {
                return (
                    <div
                        key={key}
                        className="flex items-center gap-3 rounded-lg border p-2"
                    >
                        {previewUrl ? (
                            <img
                                src={previewUrl}
                                alt={name}
                                className="h-10 w-10 rounded-md object-cover"
                            />
                        ) : (
                            <span className="flex h-10 w-10 items-center justify-center rounded-md bg-red-50 text-red-500">
                                <FaFilePdf />
                            </span>
                        )}

                        <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-medium">
                                {name}
                            </span>
                            {size != null && (
                                <span className="text-xs text-slate-500">{formatFileSize(size)}</span>
                            )}
                        </span>

                        {file && (
                            <button
                                type="button"
                                aria-label={`Hapus file ${name}`}
                                disabled={disabled}
                                onClick={() => onRemove(file)}
                                className="rounded-md p-2 text-slate-500 hover:text-red-600"
                            >
                                <FaXmark />
                            </button>
                        )}
                    </div>
                );
            })}
        </Field>
    );
}
