import { useId, useState, type FormEvent } from "react";
import { FaUndo } from "react-icons/fa";
import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";

type BackToDraftReservasiModalProps = {
    salesOrderNumber: string;
    submitting: boolean;
    onClose: () => void;
    onSubmit: (notes: string) => Promise<boolean>;
};

const BackToDraftReservasiModal = ({
    salesOrderNumber,
    submitting,
    onClose,
    onSubmit,
}: BackToDraftReservasiModalProps) => {
    const [notes, setNotes] = useState("");
    const formId = useId();
    const notesId = useId();

    const handleClose = () => {
        if (!submitting) onClose();
    };

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!submitting && await onSubmit(notes)) onClose();
    };

    return (
        <AppModal
            open
            onClose={handleClose}
            title="Back to Draft"
            icon={<FaUndo size={16} />}
            className="max-w-lg"
            footer={
                <div className="flex justify-end gap-2">
                    <Button type="button" variant="destructive" onClick={handleClose} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button type="submit" form={formId} variant="warning" disabled={submitting}>
                        {submitting ? "Memproses..." : "Kembalikan ke Draft"}
                    </Button>
                </div>
            }
        >
            <form id={formId} onSubmit={handleSubmit} className="space-y-3">
                <p className="text-sm text-muted-foreground">
                    Kembalikan reservasi {salesOrderNumber} ke status Draft.
                </p>
                <Field>
                    <FieldLabel htmlFor={notesId}>Catatan (opsional)</FieldLabel>
                    <Textarea
                        id={notesId}
                        value={notes}
                        onChange={(event) => setNotes(event.target.value)}
                        placeholder="Tulis alasan pengembalian ke Draft"
                        rows={4}
                        disabled={submitting}
                    />
                </Field>
            </form>
        </AppModal>
    );
};

export default BackToDraftReservasiModal;
