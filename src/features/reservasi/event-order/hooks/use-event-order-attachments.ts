import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "@/components/ui/toast";

const allowedTypes = ["application/pdf", "image/jpeg", "image/png"];
const maxFileSize = 5 * 1024 * 1024;

export interface EventOrderFile {
    file: File;
    previewUrl?: string;
}

export function useEventOrderAttachments() {
    const [entries, setEntries] = useState<EventOrderFile[]>([]);
    const [draggingFiles, setDraggingFiles] = useState(false);
    const objectUrls = useRef(new Set<string>());

    const revokePreviews = useCallback(() => {
        for (const url of objectUrls.current) URL.revokeObjectURL(url);
        objectUrls.current.clear();
    }, []);

    useEffect(() => revokePreviews, [revokePreviews]);

    const replaceAttachments = useCallback((files: File[]) => {
        revokePreviews();
        const next = files.map((file): EventOrderFile => {
            if (!file.type.startsWith("image/")) return { file };

            const previewUrl = URL.createObjectURL(file);
            objectUrls.current.add(previewUrl);
            return { file, previewUrl };
        });
        setEntries(next);
        setDraggingFiles(false);
    }, [revokePreviews]);

    const addAttachments = (files: FileList) => {
        const selected = Array.from(files).find((file) =>
            allowedTypes.includes(file.type) && file.size <= maxFileSize,
        );
        if (!selected) {
            toast.add({
                title: "Lampiran tidak valid",
                description: "Gunakan PDF, JPG, JPEG, atau PNG dengan ukuran maksimal 5 MB.",
                type: "warning",
            });
            return;
        }

        replaceAttachments([selected]);
        if (files.length > 1) {
            toast.add({
                title: "Hanya satu lampiran yang dapat ditambahkan",
                description: "File pertama yang memenuhi syarat akan digunakan.",
                type: "warning",
            });
        }
    };

    const removeAttachment = (file: File) => {
        replaceAttachments(entries.filter((entry) => entry.file !== file).map((entry) => entry.file));
    };

    return {
        attachments: entries.map(({ file }) => file),
        entries,
        draggingFiles,
        setDraggingFiles,
        replaceAttachments,
        addAttachments,
        removeAttachment,
    };
}
