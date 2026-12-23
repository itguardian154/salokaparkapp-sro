import { useId, type ReactNode } from "react";
import { CirclePlus, Loader2, Printer, RotateCcw, ScanBarcode, Ticket, Timer, Wallet } from "lucide-react";

import TablePagination from "@/components/data-table/table-pagination";
import DetailSection from "@/components/detail-page/detail-section";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import DepositTiketModal from "@/features/ticket-adjustment/deposit/components/deposit-tiket";
import { MAX_DEPOSIT_BARCODES } from "@/features/ticket-adjustment/deposit/types/deposit";
// import RescheduleTiketModal from "@/features/ticket-adjustment/reschedule/components/reschedule-tiket";
import { useDaftarTiket } from "../hooks/use-daftar-tiket";
import type { TicketStatusSummary } from "../types/tiket";
import { formatDate } from "../../utils/reservasi";
import ReprintTiketModal from "./reprint-tiket";

interface DaftarTiketProps {
    renderActions: (disabled: boolean) => ReactNode;
    salesOrderId: number;
    salesOrderNumber: string;
    arrivalDate: string | null;
    ticketCreatedCount: number;
    remainingCreateCount: number;
    ticketPrintedCount: number;
    onSuccess: (summary?: TicketStatusSummary) => void | Promise<void>;
}

const DaftarTiket = ({
    renderActions,
    salesOrderId,
    salesOrderNumber,
    // arrivalDate,
    ticketCreatedCount,
    remainingCreateCount,
    ticketPrintedCount,
    onSuccess,
}: DaftarTiketProps) => {
    // const canCreateReschedule = hasPermission("ticket-reschedule.create");
    const canCreateDeposit = hasPermission("deposit.create");
    const canReprintTicket = hasPermission("sales-order-ticket.reset-printed-status");
    const scannerId = useId();
    const {
        selection,
        actionLabel,
        busy,
        reprinting,
        // rescheduling,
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
    } = useDaftarTiket({ salesOrderId, salesOrderNumber, ticketCreatedCount, onSuccess });
    const TicketRow = selection ? "label" : "div";
    const canContinueSelection = reprinting
        ? canReprintTicket
        : depositing
            ? canCreateDeposit
            : false;

    if (isEmpty) {
        return (
            <DetailSection icon={Ticket} title="Tiket" variant="orange">
                <div className="flex flex-col items-center gap-4 px-5 py-10 text-center">
                    <Ticket className="size-8 text-muted-foreground" aria-hidden="true" />
                    <p className="text-sm text-muted-foreground">Belum ada tiket untuk reservasi ini.</p>
                    {renderActions(false)}
                    {!listLoading && !candidatesReady && (
                        <div className="space-y-2">
                            <p role="alert" className="text-xs text-muted-foreground">Daftar tiket gagal dimuat.</p>
                            <Button type="button" variant="outline" size="sm" onClick={reloadTicketPage}>
                                Coba Lagi
                            </Button>
                        </div>
                    )}
                </div>
            </DetailSection>
        );
    }

    const resetFeedback = result && (
        <div className="space-y-3" aria-live="polite">
            {result.confirmed.length > 0 && (
                <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950/30 dark:text-green-300">
                    <p className="font-semibold">{result.confirmed.length} tiket berhasil direset.</p>
                    <p>Setelah data diperbarui, gunakan menu Cetak Tiket untuk mencetak kembali.</p>
                    <p className="mt-1 break-words">ID tiket: {result.confirmed.join(", ")}</p>
                </div>
            )}
            {result.unconfirmed.length > 0 && (
                <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
                    <p className="font-semibold">{result.unconfirmed.length} reset belum terkonfirmasi.</p>
                    <ul className="list-disc space-y-1 pl-5">
                        {result.unconfirmed.map(({ id, message }) => (
                            <li key={id}>#{id}: {message}</li>
                        ))}
                    </ul>
                    <p>Perbarui data dan periksa status tiket sebelum mencoba reset lagi.</p>
                </div>
            )}
        </div>
    );
    return (
        <DetailSection
            icon={Ticket}
            title={selection ? (
                <>
                    <span className="sm:hidden">{actionLabel}</span>
                    <span className="hidden sm:inline">Pilih Tiket untuk {actionLabel}</span>
                </>
            ) : "Daftar Tiket"}
            variant="orange"
            className="flex max-h-full min-h-0 flex-col"
            headerClassName={`shrink-0 [&>div]:px-3 [&>div]:py-2 max-sm:[&>div>div]:gap-2 max-sm:[&>div>div>div:first-child]:gap-1.5 sm:[&>div]:px-6 sm:[&>div]:py-3 sm:[@media(max-height:30rem)]:[&>div]:py-1.5 ${selection ? "" : "max-sm:[&>div>div]:flex-col max-sm:[&>div>div]:items-stretch"
                }`}
            action={selection ? (
                <div className="flex max-w-[75%] shrink-0 flex-wrap items-center justify-end gap-1.5 sm:max-w-none sm:gap-2 max-sm:[&>button]:px-2 max-sm:[&>button]:text-xs">
                    <Button type="button" size="lg" variant="destructive" onClick={clearSelection} disabled={busy}>
                        Batal
                    </Button>
                    <Button
                        type="button"
                        size="lg"
                        variant={reprinting ? "amberBorder" : depositing ? "slate" : "purple"}
                        onClick={openConfirmation}
                        disabled={!canContinue || !canContinueSelection}
                    >
                        <span>
                            Lanjutkan ({selectionCount.toLocaleString("id-ID")}<span className="hidden sm:inline"> tiket</span>)
                        </span>
                    </Button>
                </div>
            ) : (
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5 sm:gap-2 max-sm:[&>button]:text-xs">
                    {renderActions(busy || result !== null)}
                    {/* {canCreateReschedule && (
                        <Button
                            type="button"
                            size="lg"
                            variant="purple"
                            aria-label="Reschedule"
                            title="Reschedule"
                            className="max-sm:size-10 max-sm:px-0"
                            disabled={busy || result !== null}
                            onClick={() => startSelection("reschedule")}
                        >
                            <CalendarClock size={16} aria-hidden="true" />
                            <span className="hidden sm:inline">Reschedule</span>
                        </Button>
                    )} */}
                    {canCreateDeposit && (
                        <Button
                            type="button"
                            size="lg"
                            variant="slate"
                            aria-label="Deposit"
                            title="Deposit"
                            className="max-sm:size-10 max-sm:px-0"
                            disabled={busy || result !== null}
                            onClick={() => startSelection("deposit")}
                        >
                            <Wallet size={16} aria-hidden="true" />
                            <span className="hidden sm:inline">Deposit</span>
                        </Button>
                    )}
                    {result !== null ? (
                        <Button type="button" size="lg" onClick={() => void refreshData()} disabled={busy} className="gap-2">
                            {refreshing && <Loader2 className="h-4 w-4 animate-spin" />}
                            {refreshing ? "Memperbarui..." : "Perbarui Data"}
                        </Button>
                    ) : canReprintTicket && (
                        <Button
                            type="button"
                            size="lg"
                            variant="amberBorder"
                            aria-label="Cetak Ulang"
                            title="Cetak Ulang"
                            onClick={() => startSelection("reprint")}
                            disabled={busy || ticketPrintedCount === 0}
                            className="gap-2 max-sm:size-10 max-sm:px-0"
                        >
                            <RotateCcw size={16} aria-hidden="true" />
                            <span className="hidden sm:inline">Cetak Ulang</span>
                        </Button>
                    )}
                </div>
            )}
        >
            <div className="flex min-h-0 flex-1 flex-col gap-2 p-2 sm:gap-3 sm:p-4 [@media(max-height:30rem)]:gap-1.5 [@media(max-height:30rem)]:py-1">
                <dl className="grid shrink-0 grid-cols-4 divide-x divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/80 dark:divide-slate-700 dark:border-slate-700 dark:bg-slate-900 sm:gap-3 sm:divide-x-0 sm:border-0 sm:bg-transparent dark:sm:bg-transparent">
                    {[
                        { label: "Belum Dibuat", value: remainingCreateCount, icon: CirclePlus, style: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" },
                        { label: "Sudah Dibuat", value: ticketCreatedCount, icon: Ticket, style: "bg-sky-100 text-sky-700 dark:bg-sky-950 dark:text-sky-300" },
                        { label: "Sudah Dicetak", value: ticketPrintedCount, icon: Printer, style: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300" },
                        { label: "Belum Dicetak", value: Math.max(0, ticketCreatedCount - ticketPrintedCount), icon: Timer, style: "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300" },
                    ].map(({ label, value, icon: Icon, style }) => (
                        <div key={label} className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-x-1 gap-y-0.5 px-1.5 py-1 sm:flex sm:gap-2 sm:rounded-xl sm:border sm:bg-slate-50 sm:p-3 dark:sm:bg-slate-900 sm:[@media(max-height:30rem)]:px-2 sm:[@media(max-height:30rem)]:py-0.5">
                            <span aria-hidden="true" className={`col-start-1 row-start-1 flex size-4.5 shrink-0 items-center justify-center rounded-md sm:size-9 sm:rounded-lg sm:[@media(max-height:30rem)]:hidden ${style}`}>
                                <Icon className="size-3 sm:size-[18px]" />
                            </span>
                            <div className="contents sm:block sm:min-w-0 sm:[@media(max-height:30rem)]:flex sm:[@media(max-height:30rem)]:items-center sm:[@media(max-height:30rem)]:gap-2">
                                <dt className="col-span-2 row-start-2 text-[10px] leading-tight font-medium text-muted-foreground sm:text-xs">{label}</dt>
                                <dd className="col-start-2 row-start-1 text-xs leading-none font-bold tracking-tight tabular-nums sm:text-xl sm:leading-normal sm:tracking-normal sm:[@media(max-height:30rem)]:text-sm">{value.toLocaleString("id-ID")}</dd>
                            </div>
                        </div>
                    ))}
                </dl>

                <div className="contents sm:[@media(max-height:30rem)]:grid sm:[@media(max-height:30rem)]:shrink-0 sm:[@media(max-height:30rem)]:auto-cols-fr sm:[@media(max-height:30rem)]:grid-flow-col sm:[@media(max-height:30rem)]:items-start sm:[@media(max-height:30rem)]:gap-2">
                    {canScanTickets && (
                        <form className="min-w-0 shrink-0 space-y-1.5 rounded-lg border p-2 sm:p-3 sm:[@media(max-height:30rem)]:p-1" onSubmit={(event) => void handleScan(event)}>
                            <Label htmlFor={scannerId} className="sr-only sm:not-sr-only sm:[@media(max-height:30rem)]:sr-only">Scan Barcode Tiket</Label>
                            <div className="flex gap-2">
                                <Input
                                    id={scannerId}
                                    ref={scannerRef}
                                    type="text"
                                    autoFocus
                                    autoComplete="off"
                                    spellCheck={false}
                                    readOnly={scanning}
                                    placeholder="Scan barcode atau masukkan kode tiket"
                                    className="min-w-0"
                                />
                                <Button type="submit" variant="outline" className="gap-2" disabled={scanning}>
                                    {scanning ? (
                                        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                                    ) : (
                                        <ScanBarcode size={16} aria-hidden="true" />
                                    )}
                                    {scanning ? "Mencari..." : "Pilih"}
                                </Button>
                            </div>
                            <p role="status" className="break-all text-xs text-muted-foreground">
                                {scanning ? "Mencari kode tiket di reservasi ini..." : scanMessage}
                            </p>
                        </form>
                    )}

                    {candidatesReady && (
                        <fieldset
                            className="min-w-0 shrink-0 rounded-lg border px-2 py-1 sm:px-3 sm:py-2 max-sm:[&_button]:grid max-sm:[&_button]:size-9 max-sm:[&_button]:place-items-center max-sm:[&_span]:text-[11px]"
                            disabled={busy || result !== null}
                        >
                            <TablePagination
                                currentPage={visiblePage}
                                lastPage={visiblePagination.lastPage}
                                fromPage={visiblePagination.from}
                                toPage={visiblePagination.to}
                                totalData={visiblePagination.total}
                                onPrev={() => changePage(visiblePage - 1)}
                                onNext={() => changePage(visiblePage + 1)}
                            />
                        </fieldset>
                    )}
                </div>

                <div className="flex min-h-0 flex-1 flex-col gap-2 rounded-lg border p-2 sm:p-3 [@media(max-height:30rem)]:py-1">
                    {selection && candidatesReady && visibleTickets.length > 0 && (
                        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b pb-2">
                            <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold sm:text-sm">
                                <input
                                    type="checkbox"
                                    className="size-5 shrink-0 sm:size-4"
                                    checked={allSelected}
                                    disabled={selectionDisabled || selectableTickets.length === 0}
                                    onChange={(event) => updateSelection(selectableTickets, event.target.checked)}
                                />
                                Pilih semua di halaman ini
                            </label>

                            <span className="text-xs text-muted-foreground tabular-nums">
                                {selectionCount.toLocaleString("id-ID")} tiket dipilih
                            </span>
                            {exceedsDepositLimit && (
                                <p role="alert" className="w-full text-xs text-destructive">
                                    Maksimal {MAX_DEPOSIT_BARCODES} tiket per pengajuan deposit.
                                </p>
                            )}
                        </div>
                    )}
                    <div
                        role="region"
                        aria-label="Baris daftar tiket"
                        tabIndex={0}
                        className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain rounded-md after:h-16 focus-visible:outline-2 focus-visible:outline-ring max-md:[@media(max-height:36rem)]:after:block md:[@media(max-height:30rem)]:after:block"
                    >
                        {resetFeedback}
                        {listLoading ? (
                            <div className="flex items-center justify-center gap-2 p-4 text-sm text-muted-foreground">
                                <Loader2 className="h-5 w-5 animate-spin" />Mengambil daftar tiket...
                            </div>
                        ) : candidatesReady && visibleTickets.length > 0 ? (
                            visibleTickets.map((ticket) => (
                                <TicketRow key={ticket.id} className="flex items-start gap-2 rounded-xl border p-2 max-sm:border-slate-200 max-sm:bg-slate-50/70 dark:max-sm:border-slate-700 dark:max-sm:bg-slate-900/70 sm:items-center sm:gap-3 sm:rounded-md sm:p-3">
                                    {selection && (
                                        <input
                                            type="checkbox"
                                            className="mt-0.5 size-5 shrink-0 sm:mt-0 sm:size-4"
                                            checked={selection.tickets.has(ticket.id)}
                                            disabled={selectionDisabled || !isSelectable(ticket)}
                                            onChange={(event) => updateSelection([ticket], event.target.checked)}
                                        />
                                    )}
                                    <span aria-hidden="true" className={`mt-0.5 size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300 sm:mt-0 sm:size-5 sm:bg-transparent sm:text-primary dark:sm:bg-transparent dark:sm:text-primary ${selection ? "hidden sm:flex" : "flex"}`}>
                                        <Ticket className="size-4 sm:size-5" />
                                    </span>
                                    <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold [overflow-wrap:anywhere] sm:truncate">{ticket.product_name}</p>
                                            <p className="break-all text-xs text-muted-foreground sm:truncate">{ticket.barcode}</p>
                                            {ticket.is_reschedule && ticket.date_plan && (
                                                <p className="text-xs text-muted-foreground">Jadwal baru {formatDate(ticket.date_plan)}</p>
                                            )}
                                        </div>
                                        <div className="flex shrink-0 flex-wrap items-center gap-1 sm:flex-col sm:items-end">
                                            {ticket.date_used != null ? (
                                                <Badge variant="muted">Sudah Digunakan</Badge>
                                            ) : ticket.is_printed ? (
                                                <Badge variant="success">Sudah Dicetak</Badge>
                                            ) : (
                                                <Badge variant="warning">Belum Dicetak</Badge>
                                            )}
                                            {ticket.is_reschedule && <Badge variant="violet">Sudah Reschedule</Badge>}
                                        </div>
                                    </div>
                                </TicketRow>
                            ))
                        ) : candidatesReady ? (
                            <p className="p-4 text-center text-sm text-muted-foreground">
                                {reprinting ? "Tidak ada tiket tercetak yang bisa dicetak ulang." : "Tidak ada tiket di halaman ini."}
                            </p>
                        ) : (
                            <div className="space-y-2 p-4 text-center">
                                {!reprinting && <p role="alert" className="text-sm text-muted-foreground">Daftar tiket gagal dimuat.</p>}
                                <Button type="button" variant="outline" onClick={reprinting ? () => void loadReprintTickets() : reloadTicketPage}>
                                    Coba Lagi
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* {confirmationOpen && rescheduling && (
                <RescheduleTiketModal
                    salesOrderId={salesOrderId}
                    salesOrderNumber={salesOrderNumber}
                    arrivalDate={arrivalDate}
                    tickets={confirmationTickets}
                    onClose={closeConfirmation}
                    onSuccess={handleTicketAdjustmentSuccess}
                />
            )} */}
            {confirmationOpen && depositing && canCreateDeposit && (
                <DepositTiketModal
                    salesOrderId={salesOrderId}
                    tickets={confirmationTickets}
                    onClose={closeConfirmation}
                    onSuccess={handleTicketAdjustmentSuccess}
                />
            )}
            {confirmationOpen && reprinting && canReprintTicket && (
                <ReprintTiketModal
                    tickets={confirmationTickets}
                    submitting={submitting}
                    onClose={closeConfirmation}
                    onConfirm={() => void handleReset()}
                />
            )}
        </DetailSection>
    );
};

export default DaftarTiket;
