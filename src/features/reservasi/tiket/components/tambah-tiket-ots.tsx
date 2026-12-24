import DetailSection from "@/components/detail-page/detail-section";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import { getActivePaymentMethods, getPaymentMethodErrorMessage } from "@/features/konfigurasi/metode/service/payment-method";
import type { PaymentMethodRecord } from "@/features/konfigurasi/metode/types/payment-method";
import { formatDateTime } from "@/lib/utils";
import { Ticket, TicketPlus } from "lucide-react";
import { useEffect, useState } from "react";
import type { ReservasiItem } from "../../types/reservasi";
import { useCreateTicketAddition } from "../hooks/use-create-ticket-addition";
import type { TicketAdditionTransaction } from "../types/ticket-additions";
import type { Ticket as TicketData } from "../types/tiket";
import CetakTiketModal from "./cetak-tiket";
import TambahTiketOtsModal from "./tambah-tiket-ots-modal";

type TambahTiketOtsProps = {
  salesOrderId: number;
  items?: ReservasiItem[] | null;
  transactions?: TicketAdditionTransaction[] | null;
  ticketAdditionTotal?: number | string | null;
  showPrice: boolean;
  onSuccess: (signal: AbortSignal) => Promise<void>;
};

export default function TambahTiketOts({
  salesOrderId,
  items,
  transactions,
  ticketAdditionTotal,
  showPrice,
  onSuccess,
}: TambahTiketOtsProps) {
  const canCreateTicketAddition = hasPermission("sales-order-ticket-addtional.create");
  const canPrintTicket = hasPermission("sales-order-ticket.print");
  const [modalOpen, setModalOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [printBatch, setPrintBatch] = useState<{ id: number; tickets: TicketData[]; signal: AbortSignal }>();
  const [pendingAdditionIds, setPendingAdditionIds] = useState<Set<number>>(() => new Set());
  const [paymentMethodsResult, setPaymentMethodsResult] = useState<{ methods: PaymentMethodRecord[]; error?: string }>();
  const [paymentMethodsAttempt, setPaymentMethodsAttempt] = useState(0);
  const { preview, previewing, submitting, requestPreview, clearPreview, submit } =
    useCreateTicketAddition(salesOrderId, canPrintTicket, async (signal, additionId, tickets) => {
      setModalOpen(false);
      if (additionId !== undefined) {
        setPendingAdditionIds((ids) => new Set(ids).add(additionId));
      }

      if (canPrintTicket && additionId !== undefined && tickets.length > 0) {
        setPrintBatch({ id: additionId, tickets, signal });
        setPrintOpen(true);
        return;
      }

      toast.add({
        title: "Tiket OTS menunggu cetak.",
        description: canPrintTicket
          ? "Cetak otomatis belum tersedia. Buka Daftar Tiket untuk mencetak."
          : "Petugas yang memiliki akses cetak dapat mencetaknya dari Daftar Tiket.",
        type: "info",
      });
      await onSuccess(signal);
    });
  const product = items?.find((item) => item.is_ticket === true);
  const hasNoTicketItems = items?.every((item) => item.is_ticket === false) === true;
  const historyAvailable = Array.isArray(transactions) || (ticketAdditionTotal != null && Number(ticketAdditionTotal) === 0);
  const pendingIds = new Set(pendingAdditionIds);
  const rows = (Array.isArray(transactions) ? transactions : []).filter((transaction) => {
    const tickets = transaction.tickets;
    if (Array.isArray(tickets) && tickets.some((ticket) => ticket?.is_printed === false)) {
      pendingIds.add(transaction.id);
    } else if (Array.isArray(tickets) && tickets.length > 0 && tickets.every((ticket) => ticket?.is_printed === true)) {
      pendingIds.delete(transaction.id);
    }
    return !pendingIds.has(transaction.id);
  });

  useEffect(() => {
    if (!modalOpen || hasNoTicketItems) return;
    const controller = new AbortController();

    async function loadMethods() {
      try {
        const methods = await getActivePaymentMethods(controller.signal);
        if (!controller.signal.aborted) setPaymentMethodsResult({ methods });
      } catch (error) {
        if (!controller.signal.aborted) {
          setPaymentMethodsResult({
            methods: [],
            error: getPaymentMethodErrorMessage(error, "Gagal memuat metode pembayaran."),
          });
        }
      }
    }

    void loadMethods();
    return () => controller.abort();
  }, [modalOpen, hasNoTicketItems, paymentMethodsAttempt]);

  function openModal() {
    if (!canCreateTicketAddition || printOpen) return;
    setPaymentMethodsResult(undefined);
    setModalOpen(true);
  }

  function reloadPaymentMethods() {
    setPaymentMethodsResult(undefined);
    setPaymentMethodsAttempt((attempt) => attempt + 1);
  }

  function closeModal() {
    clearPreview();
    setModalOpen(false);
  }

  async function completePrint(batch: NonNullable<typeof printBatch>) {
    await onSuccess(batch.signal);
    if (batch.signal.aborted) return;

    setPendingAdditionIds((ids) => {
      const remaining = new Set(ids);
      remaining.delete(batch.id);
      return remaining;
    });
    setPrintBatch(undefined);
    toast.add({ title: "Transaksi penambahan tiket OTS berhasil.", type: "success" });
  }

  return (
    <DetailSection
      icon={Ticket}
      title="Riwayat Penambahan Tiket"
      variant="orange"
      headerClassName="max-sm:[&>div]:px-3"
      action={canCreateTicketAddition && (
        <Button
          type="button"
          variant="success"
          size="lg"
          className="gap-2 max-sm:text-xs"
          onClick={openModal}
          disabled={hasNoTicketItems || previewing || submitting || printOpen}
        >
          <TicketPlus size={16} aria-hidden="true" />
          Tambah Tiket
        </Button>
      )}
    >
      <div className="p-3 sm:p-4">
        {rows.length ? (
          <ul className="space-y-2">
            {rows.map((transaction) => {
              const quantity = transaction.quantity ?? transaction.tickets_count ?? transaction.tickets?.length;

              return (
                <li key={transaction.id} className="flex items-center gap-3 rounded-xl border p-2.5 sm:rounded-md sm:p-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300">
                    <Ticket className="size-4" aria-hidden="true" />
                  </span>
                  <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">Transaksi #{transaction.id}</p>
                      {transaction.created_at && (
                        <p className="text-xs text-muted-foreground">{formatDateTime(transaction.created_at)}</p>
                      )}
                    </div>
                    <span className="text-sm font-semibold tabular-nums">{quantity == null ? "-" : `${quantity} tiket`}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="p-4 text-center text-sm text-muted-foreground">
            {historyAvailable ? "Belum ada transaksi penambahan tiket OTS." : "Riwayat transaksi penambahan tiket belum tersedia."}
          </p>
        )}
        {hasNoTicketItems && (
          <p className="p-4 text-center text-sm text-muted-foreground">Tidak ada produk tiket OTS untuk reservasi ini.</p>
        )}
      </div>

      {canCreateTicketAddition && modalOpen && !hasNoTicketItems && (
        <TambahTiketOtsModal
          salesOrderId={salesOrderId}
          paymentMethods={paymentMethodsResult?.methods ?? []}
          paymentMethodsLoading={!paymentMethodsResult}
          paymentMethodsError={paymentMethodsResult?.error}
          onReloadPaymentMethods={reloadPaymentMethods}
          product={product}
          showPrice={showPrice}
          preview={preview}
          previewing={previewing}
          submitting={submitting}
          printAfterSave={canPrintTicket}
          onClose={closeModal}
          onBack={clearPreview}
          onPreview={requestPreview}
          onConfirm={submit}
        />
      )}
      {canPrintTicket && printBatch && (
        <CetakTiketModal
          key={printBatch.id}
          open={printOpen}
          salesOrderId={salesOrderId}
          additionTickets={printBatch.tickets}
          onClose={() => setPrintOpen(false)}
          onSuccess={() => completePrint(printBatch)}
        />
      )}
    </DetailSection>
  );
}
