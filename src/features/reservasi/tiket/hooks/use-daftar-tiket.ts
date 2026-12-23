import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { toast } from "@/components/ui/toast";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import { MAX_DEPOSIT_BARCODES } from "@/features/ticket-adjustment/deposit/types/deposit";
import { getUnusedSalesOrderTickets, isPrintedAndUnused, resetPrintedStatus } from "../service/tiket-service";
import type { Ticket as TicketData, TicketStatusSummary } from "../types/tiket";
import { getTicketErrorMessage } from "../utils/ticket-error";
import { useTicketPage } from "./use-ticket-page";

type TicketId = TicketData["id"];
const reprintPageSize = 25;

interface TicketSelection {
    action: "reprint" | "reschedule" | "deposit";
    tickets: Map<TicketId, TicketData>;
}

interface ReprintTicketList {
    tickets: TicketData[];
    page: number;
}

interface ResetResult {
    confirmed: TicketId[];
    unconfirmed: { id: TicketId; message: string }[];
}

interface UseDaftarTiketOptions {
    salesOrderId: number;
    salesOrderNumber: string;
    ticketCreatedCount: number;
    onSuccess: (summary?: TicketStatusSummary) => void | Promise<void>;
}

export function useDaftarTiket({ salesOrderId, salesOrderNumber, ticketCreatedCount, onSuccess }: UseDaftarTiketOptions) {
    const {
        tickets, pagination, page, loading, ready: pageReady, reloadTicketPage, changeTicketPage, markTicketsUnprinted,
    } = useTicketPage(salesOrderId, salesOrderNumber, ticketCreatedCount);

    const [submitting, setSubmitting] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [result, setResult] = useState<ResetResult | null>(null);
    const [selection, setSelection] = useState<TicketSelection | null>(null);
    const [reprintList, setReprintList] = useState<ReprintTicketList | "error" | null>(null);
    const [confirmationOpen, setConfirmationOpen] = useState(false);
    const [scanning, setScanning] = useState(false);
    const [scanMessage, setScanMessage] = useState("");
    const submitLock = useRef(false);
    const scannerRef = useRef<HTMLInputElement>(null);
    const selectionRequest = useRef<AbortController | null>(null);
    const scanCandidates = useRef<TicketData[] | null>(null);
    const busy = submitting || refreshing;
    const reprinting = selection?.action === "reprint";
    const rescheduling = selection?.action === "reschedule";
    const depositing = selection?.action === "deposit";
    const canScanTickets = rescheduling || depositing;
    const actionLabel = reprinting ? "Cetak Ulang" : depositing ? "Deposit" : "Reschedule";
    const confirmationTickets = useMemo(
        () => selection && confirmationOpen ? [...selection.tickets.values()] : [],
        [selection, confirmationOpen],
    );

    useEffect(() => () => selectionRequest.current?.abort(), []);

    const reprintPage = reprintList && reprintList !== "error" ? reprintList : null;
    const reprintTotal = reprintPage?.tickets.length ?? 0;
    const reprintOffset = ((reprintPage?.page ?? 1) - 1) * reprintPageSize;
    const visibleTickets = reprinting
        ? reprintPage?.tickets.slice(reprintOffset, reprintOffset + reprintPageSize) ?? []
        : tickets;
    const visiblePage = reprinting ? reprintPage?.page ?? 1 : page;
    const visiblePagination = reprinting ? {
        from: visibleTickets.length ? reprintOffset + 1 : 0,
        to: reprintOffset + visibleTickets.length,
        total: reprintTotal,
        lastPage: Math.max(1, Math.ceil(reprintTotal / reprintPageSize)),
    } : pagination;

    const isSelectable = (ticket: TicketData) => reprinting
        ? isPrintedAndUnused(ticket)
        : ticket.date_used == null && (!depositing || Boolean(ticket.barcode?.trim()));
    const selectableTickets = selection ? visibleTickets.filter(isSelectable) : [];
    const selectionCount = selection?.tickets.size ?? 0;
    const exceedsDepositLimit = depositing && selectionCount > MAX_DEPOSIT_BARCODES;

    const listLoading = reprinting ? reprintList === null : loading;
    const candidatesReady = reprinting ? reprintPage !== null : pageReady;
    const canContinue = selectionCount > 0 && !exceedsDepositLimit && !busy && !scanning && result === null;
    const allSelected = selectableTickets.length > 0 && selectableTickets.every((ticket) => selection?.tickets.has(ticket.id));
    const selectionDisabled = !candidatesReady || busy || result !== null;

    const updateSelection = (affectedTickets: TicketData[], checked: boolean) => {
        setSelection((current) => {
            if (current === null) return current;

            const next = new Map(current.tickets);
            for (const ticket of affectedTickets) {
                if (checked) next.set(ticket.id, ticket);
                else next.delete(ticket.id);
            }
            return { ...current, tickets: next };
        });
    };

    const closeConfirmation = () => {
        if (submitLock.current) return;
        setConfirmationOpen(false);
        scannerRef.current?.focus();
    };

    const clearSelection = () => {
        selectionRequest.current?.abort();
        selectionRequest.current = null;
        scanCandidates.current = null;
        setReprintList(null);
        setScanning(false);
        setScanMessage("");
        setConfirmationOpen(false);
        setSelection(null);
    };

    const loadReprintTickets = async () => {
        if (selectionRequest.current) return;

        const controller = new AbortController();
        selectionRequest.current = controller;
        setReprintList(null);
        try {
            const candidates = await getUnusedSalesOrderTickets(
                salesOrderId, salesOrderNumber, ticketCreatedCount, controller.signal,
            );
            if (!controller.signal.aborted) {
                setReprintList({ tickets: candidates.filter(isPrintedAndUnused), page: 1 });
            }
        } catch (error) {
            if (!controller.signal.aborted) {
                setReprintList("error");
                toast.add({
                    title: "Gagal memuat tiket tercetak",
                    description: getTicketErrorMessage(error, "Daftar tiket belum tersedia."),
                    type: "error",
                });
            }
        } finally {
            if (selectionRequest.current === controller) selectionRequest.current = null;
        }
    };

    const handleScan = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const input = scannerRef.current;
        const code = input?.value.trim();
        if (!input || !code || !canScanTickets || confirmationOpen || selectionRequest.current) return;

        const controller = new AbortController();
        selectionRequest.current = controller;
        setScanning(true);
        setScanMessage("");
        input.focus();

        try {
            const candidates = scanCandidates.current ?? await getUnusedSalesOrderTickets(
                salesOrderId, salesOrderNumber, ticketCreatedCount, controller.signal,
            );
            if (controller.signal.aborted) return;

            scanCandidates.current = candidates;
            const matches = candidates.filter((ticket) => ticket.barcode?.trim() === code && isSelectable(ticket));
            input.value = "";
            if (matches.length === 0) {
                toast.add({ title: "Barcode tidak cocok dengan tiket yang tersedia.", type: "error" });
                return;
            }
            updateSelection(matches, true);
            setScanMessage(`${matches.length} tiket dicentang.`);
        } catch (error) {
            if (!controller.signal.aborted) {
                toast.add({
                    title: "Gagal mencari kode tiket",
                    description: getTicketErrorMessage(error, "Coba lagi."),
                    type: "error",
                });
            }
        } finally {
            if (selectionRequest.current === controller) {
                selectionRequest.current = null;
                setScanning(false);
            }
        }
    };

    const reloadReservation = async (summary?: TicketStatusSummary) => {
        try {
            await onSuccess(summary);
            return true;
        } catch (err) {
            toast.add({
                title: "Gagal memperbarui detail reservasi",
                description: getTicketErrorMessage(err, "Muat ulang detail reservasi untuk mencoba lagi."),
                type: "error",
            });
            return false;
        }
    };

    const handleTicketAdjustmentSuccess = async () => {
        const refreshed = await reloadReservation();
        clearSelection();
        if (!refreshed) reloadTicketPage();
    };

    const handleReset = async () => {
        if (!hasPermission("sales-order-ticket.reset-printed-status") || selection?.action !== "reprint" || !confirmationOpen || !canContinue || submitLock.current) return;

        submitLock.current = true;
        setSubmitting(true);
        const ids = [...selection.tickets.keys()];
        try {
            let confirmed: TicketId[] = [];
            let failureMessage = "Status reset belum terkonfirmasi.";
            let responseMatchesOrder = false;
            let summary: TicketStatusSummary | undefined;

            try {
                const { data } = await resetPrintedStatus(salesOrderId, ids);
                responseMatchesOrder = Number(data.sales_order_id) === salesOrderId;
                if (!responseMatchesOrder) throw new Error("Respons reset tidak sesuai dengan Sales Order.");

                if (data.summary && [
                    data.summary.ticket_created_count,
                    data.summary.ticket_printed_count,
                    data.summary.ticket_used_count,
                ].every((count) => Number.isInteger(count) && count >= 0)) {
                    summary = data.summary;
                }

                const returnedIds = new Set(Object.values(data.ticket_ids ?? {}).map(Number));
                if (returnedIds.size !== Number(data.reset_count)) {
                    throw new Error("Respons reset tidak sesuai dengan Sales Order atau jumlah tiket.");
                }
                confirmed = ids.filter((id) => returnedIds.has(Number(id)));
            } catch (error) {
                failureMessage = getTicketErrorMessage(error, failureMessage);
            }

            const confirmedIds = new Set(confirmed);
            const unconfirmed = ids
                .filter((id) => !confirmedIds.has(id))
                .map((id) => ({ id, message: failureMessage }));
            setResult({ confirmed, unconfirmed });
            if (confirmed.length > 0) {
                toast.add({
                    title: `${confirmed.length} tiket berhasil direset.`,
                    type: "success",
                });
            }
            if (unconfirmed.length > 0) {
                toast.add({
                    title: `${unconfirmed.length} reset belum terkonfirmasi.`,
                    description: "Perbarui data dan periksa status tiket sebelum mencoba lagi.",
                    type: "warning",
                });
            }
            markTicketsUnprinted(confirmedIds);
            if (responseMatchesOrder) await reloadReservation(summary);
        } finally {
            clearSelection();
            submitLock.current = false;
            setSubmitting(false);
        }
    };

    const refreshData = async () => {
        if (submitLock.current || busy) return;
        submitLock.current = true;
        setRefreshing(true);
        try {
            await reloadReservation();
        } finally {
            submitLock.current = false;
            setRefreshing(false);
        }
    };

    const changePage = (nextPage: number) => {
        if (busy || result !== null || nextPage === visiblePage) return;
        if (reprinting && reprintPage) {
            setReprintList({ ...reprintPage, page: nextPage });
            return;
        }

        changeTicketPage(nextPage);
    };

    const startSelection = (action: TicketSelection["action"]) => {
        setSelection({ action, tickets: new Map() });
        if (action === "reprint") void loadReprintTickets();
    };

    const openConfirmation = () => setConfirmationOpen(true);
    const isEmpty = !selection && result === null && tickets.length === 0 && pagination.total === 0 && ticketCreatedCount === 0;

    return {
        selection,
        actionLabel,
        busy,
        reprinting,
        rescheduling,
        depositing,
        confirmationOpen,
        confirmationTickets,
        selectionCount,
        canContinue,
        clearSelection,
        startSelection,
        openConfirmation,
        result,
        refreshData,
        refreshing,
        canScanTickets,
        handleScan,
        scannerRef,
        scanning,
        scanMessage,
        candidatesReady,
        visiblePage,
        visiblePagination,
        changePage,
        visibleTickets,
        allSelected,
        selectionDisabled,
        selectableTickets,
        updateSelection,
        exceedsDepositLimit,
        listLoading,
        isSelectable,
        loadReprintTickets,
        reloadTicketPage,
        closeConfirmation,
        handleTicketAdjustmentSuccess,
        submitting,
        handleReset,
        isEmpty,
    };
}
