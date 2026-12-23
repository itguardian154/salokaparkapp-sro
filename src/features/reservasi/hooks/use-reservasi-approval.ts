import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import { toast } from "@/components/ui/toast";
import { getApiErrorMessage } from "@/lib/api-error";
import {
    acceptReservasiEventOrders,
    checkEventOrderAcceptPermission,
    checkReservasiApprovalPermission,
    performReservasiApproval,
    type ReservasiApprovalAction,
} from "../service/reservasi-approval-service";
import { backToDraftReservasi } from "../service/reservasi-back-to-draft-service";

type ReservasiApprovalOptions = {
    salesOrderId: number | null;
    salesOrderNumber?: string;
    status?: string;
    allowBackToDraft: boolean;
    onSuccess: () => Promise<void>;
};

type ApprovalAction = ReservasiApprovalAction | "accept" | "back-to-draft";

const approvalActionLabels: Record<ApprovalAction, string> = {
    submit: "Submit",
    approve: "Approve",
    reject: "Reject",
    accept: "Accept",
    "back-to-draft": "Back to Draft",
};

const useReservasiApproval = ({
    salesOrderId,
    salesOrderNumber,
    status,
    allowBackToDraft,
    onSuccess,
}: ReservasiApprovalOptions) => {
    const [approvalRevision, setApprovalRevision] = useState(0);
    const [allowedApprovalKey, setAllowedApprovalKey] = useState<string | null>(null);
    const [allowedAcceptKey, setAllowedAcceptKey] = useState<string | null>(null);
    const [processingApproval, setProcessingApproval] = useState<ApprovalAction | null>(null);
    const approvalStatus = status?.trim().toLowerCase();
    const approvalKey = salesOrderId === null
        ? null
        : `${salesOrderId}:${approvalStatus}:${approvalRevision}`;
    const canApprove = approvalKey !== null && approvalKey === allowedApprovalKey;
    const canAccept = approvalKey !== null && approvalKey === allowedAcceptKey;
    const canSubmit = salesOrderId !== null && approvalStatus === "draft";
    const canBackToDraft = salesOrderId !== null && allowBackToDraft;

    useEffect(() => {
        if (salesOrderId === null || approvalKey === null) return;

        const controller = new AbortController();
        const checkPermission = async (
            check: typeof checkReservasiApprovalPermission,
            setAllowedKey: (key: string | null) => void,
            errorTitle: string,
        ) => {
            try {
                const allowed = await check(salesOrderId, controller.signal);
                if (!controller.signal.aborted) setAllowedKey(allowed ? approvalKey : null);
            } catch (error) {
                if (!controller.signal.aborted) {
                    setAllowedKey(null);
                    toast.add({
                        title: errorTitle,
                        description: getApiErrorMessage(error, "") || undefined,
                        type: "error",
                    });
                }
            }
        };
        void checkPermission(checkReservasiApprovalPermission, setAllowedApprovalKey, "Gagal memeriksa izin approval reservasi");
        void checkPermission(checkEventOrderAcceptPermission, setAllowedAcceptKey, "Gagal memeriksa izin Accept Event Order");

        return () => controller.abort();
    }, [salesOrderId, approvalKey]);

    const handleApprovalAction = async (action: ApprovalAction, notes = ""): Promise<boolean> => {
        if (processingApproval !== null || salesOrderId === null) return false;
        const allowed = {
            submit: canSubmit,
            approve: canApprove,
            reject: canApprove,
            accept: canAccept,
            "back-to-draft": canBackToDraft,
        };
        if (!allowed[action]) return false;

        setProcessingApproval(action);
        const label = approvalActionLabels[action];
        const documentLabel = action === "accept" ? "Event Order" : "reservasi";
        const subject = action === "accept" ? "Event Order untuk reservasi" : "reservasi";
        try {
            if (action !== "back-to-draft") {
                const confirmation = await Swal.fire({
                    title: `Konfirmasi ${label}`,
                    text: `Lanjutkan ${label.toLowerCase()} untuk ${subject} ${salesOrderNumber || "ini"}?`,
                    icon: "question",
                    confirmButtonText: `Ya, ${label}`,
                    confirmButtonColor: "#107254",
                    showCancelButton: true,
                    cancelButtonText: "Batal",
                    cancelButtonColor: "var(--color-red-500)",
                    reverseButtons: true,
                });
                if (!confirmation.isConfirmed) return false;
            }

            const response = action === "back-to-draft"
                ? await backToDraftReservasi(salesOrderId, notes)
                : action === "accept"
                    ? await acceptReservasiEventOrders(salesOrderId)
                    : await performReservasiApproval(action, salesOrderId);
            const approvers = "next_approvers" in response ? response.next_approvers : undefined;
            const nextApprovers = action === "submit" && Array.isArray(approvers) && approvers.length > 0
                ? `Approver berikutnya ${approvers.join(", ")}.`
                : undefined;
            const message = typeof response.message === "string" ? response.message : undefined;
            toast.add({
                title: `${label} ${documentLabel} berhasil`,
                description: [message, nextApprovers].filter(Boolean).join("\n") || undefined,
                type: "success",
            });

            try {
                await onSuccess();
            } catch (error) {
                toast.add({
                    title: "Gagal memperbarui detail reservasi",
                    description: getApiErrorMessage(error, "") || undefined,
                    type: "error",
                });
            } finally {
                setApprovalRevision((revision) => revision + 1);
            }
            return true;
        } catch (error) {
            toast.add({
                title: `${label} ${documentLabel} gagal`,
                description: getApiErrorMessage(error, "") || undefined,
                type: "error",
            });
            return false;
        } finally {
            setProcessingApproval(null);
        }
    };

    return { canSubmit, canApprove, canAccept, canBackToDraft, processingApproval, handleApprovalAction };
};

export default useReservasiApproval;
