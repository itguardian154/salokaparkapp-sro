import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { toast } from "@/components/ui/toast";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import {
  checkPrinterConnection,
  type PrinterTicketPayload,
} from "../service/printer-service";
import {
  getPrintCandidates,
  markTicketsPrinted,
} from "../service/tiket-service";
import type { Ticket as TicketData } from "../types/tiket";
import { getTicketVisitDate } from "../utils/ticket-date";
import { getTicketErrorMessage } from "../utils/ticket-error";
import { PrinterConnectionError, usePrinter } from "./use-printer";

export type UseCetakTiketOptions = {
  open: boolean;
  onClose: () => void;
  salesOrderId: number;
  onSuccess?: () => void | Promise<void>;
} & (
  | { additionTickets?: never; ticket_created_count: number; ticket_printed_count: number }
  | { additionTickets: TicketData[]; ticket_created_count?: never; ticket_printed_count?: never }
);

type PrintPhase =
  | "idle"
  | "checking"
  | "sending"
  | "syncing"
  | "sync_failed"
  | "refresh_failed"
  | "unknown"
  | "done";

const formatTicketDate = (value: string | null): string => {
  if (!value) return "-";

  const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (dateOnly) {
    return `${dateOnly[3]}-${dateOnly[2]}-${dateOnly[1]}`;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
};

export const useCetakTiket = ({
  open,
  onClose,
  salesOrderId,
  ticket_created_count,
  ticket_printed_count,
  additionTickets,
  onSuccess,
}: UseCetakTiketOptions) => {
  const canPrintTicket = hasPermission("sales-order-ticket.print");
  const { printing, cetakTiket } = usePrinter();

  const [loadingCandidates, setLoadingCandidates] = useState(false);

  // Ref mengunci klik secara sinkron sebelum React melakukan render ulang.
  const printLockRef = useRef(false);
  const syncLockRef = useRef(false);
  const autoPrintStarted = useRef(false);
  const [printPhase, setPrintPhase] = useState<PrintPhase>("idle");
  const [candidates, setCandidates] = useState<{
    key: string;
    tickets: TicketData[];
  } | null>(null);
  const [quantityInput, setQuantityInput] = useState<string | null>(null);

  const remainingQuantity = additionTickets?.length ?? Math.max(
    (ticket_created_count ?? 0) - (ticket_printed_count ?? 0),
    0,
  );
  const quantityValue = quantityInput ?? String(remainingQuantity);
  const requestedQuantity = Number(quantityValue);
  const isValidQuantity =
    Number.isInteger(requestedQuantity) &&
    requestedQuantity > 0 &&
    requestedQuantity <= remainingQuantity;

  const candidateKey = `${salesOrderId}:${quantityValue}`;
  const candidatesReady = open && (additionTickets !== undefined || candidates?.key === candidateKey);
  const tickets = useMemo(
    () => (candidatesReady ? additionTickets ?? candidates?.tickets ?? [] : []),
    [candidatesReady, additionTickets, candidates],
  );

  // Mengambil kandidat tiket yang belum dicetak.
  useEffect(() => {
    // Jangan mengambil ulang kandidat dari batch yang sudah dikirim
    // atau yang hasil pengirimannya belum dapat dipastikan.
    if (printLockRef.current || additionTickets) return;

    setCandidates(null);
    if (!canPrintTicket || !open || !isValidQuantity) {
      setLoadingCandidates(false);
      return;
    }

    let cancelled = false;

    const fetchCandidates = async () => {
      try {
        const response = await getPrintCandidates(salesOrderId, {
          quantity: requestedQuantity,
        });
        if (!cancelled) {
          setCandidates({
            key: candidateKey,
            tickets: response.data.tickets ?? [],
          });
        }
      } catch (err) {
        if (cancelled) return;

        toast.add({
          title: "Gagal mengambil daftar tiket",
          description: getTicketErrorMessage(
            err,
            "Daftar tiket belum tersedia.",
          ),
          type: "error",
        });
      } finally {
        if (!cancelled) {
          setLoadingCandidates(false);
        }
      }
    };

    setLoadingCandidates(true);
    const timeout = window.setTimeout(fetchCandidates, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [
    canPrintTicket,
    open,
    requestedQuantity,
    isValidQuantity,
    candidateKey,
    salesOrderId,
    additionTickets,
  ]);

  // Konversi data tiket SRO ke format aplikasi printer.
  const printerPayload: PrinterTicketPayload[] = useMemo(() => {
    return tickets.map((ticket: TicketData) => {
      const ticketDate = formatTicketDate(getTicketVisitDate(ticket));

      return {
        id: ticket.id,
        barcode: ticket.barcode,

        line1: ticket.barcode,
        line2: `Nama Group: ${ticket.group_name ?? "-"}`,
        line3: `Tanggal: ${ticketDate}`,
        line4: " ",
        line5: " ",
        line6: "SALOKA THEME PARK",
      };
    });
  }, [tickets]);

  const isLoading = loadingCandidates;
  const isBusy =
    printing ||
    printPhase === "checking" ||
    printPhase === "sending" ||
    printPhase === "syncing";

  const hasValidCandidates =
    printerPayload.length > 0 &&
    printerPayload.length === requestedQuantity &&
    new Set(printerPayload.map((ticket) => ticket.id)).size ===
      printerPayload.length &&
    new Set(printerPayload.map((ticket) => ticket.barcode)).size ===
      printerPayload.length &&
    printerPayload.every((ticket) =>
      Boolean(String(ticket.barcode ?? "").trim()),
    );

  useEffect(() => {
    if (
      candidatesReady &&
      !isLoading &&
      printPhase === "idle" &&
      !hasValidCandidates
    ) {
      toast.add({
        title: "Kandidat tiket tidak sesuai",
        description: `Periksa jumlah, ID, dan barcode sebelum mencetak (${printerPayload.length}/${requestedQuantity} tiket).`,
        type: "warning",
      });
    }
  }, [
    candidatesReady,
    isLoading,
    printPhase,
    hasValidCandidates,
    printerPayload.length,
    requestedQuantity,
  ]);

  const canPrint =
    canPrintTicket &&
    !isLoading &&
    !isBusy &&
    isValidQuantity &&
    printPhase === "idle" &&
    candidatesReady &&
    hasValidCandidates;

  const canRetrySync = open && Boolean(additionTickets) && canPrintTicket &&
    (printPhase === "sync_failed" || printPhase === "refresh_failed");

  const syncPrintedTickets = async (ticketIds: number[], alreadyConfirmed = false) => {
    if (syncLockRef.current) return;

    syncLockRef.current = true;
    setPrintPhase("syncing");
    try {
      let statusConfirmed = alreadyConfirmed;
      if (!alreadyConfirmed) {
        try {
          const result = await markTicketsPrinted(salesOrderId, ticketIds);
          statusConfirmed = Number(result?.sales_order_id) === salesOrderId;
        } catch {
          // Request dapat gagal setelah backend memperbarui status tiket.
        }
      }

      if (!statusConfirmed) {
        toast.add({
          title: "Status cetak batch belum terkonfirmasi",
          description: additionTickets
            ? "Coba sinkronkan kembali status cetak."
            : "Periksa hasil cetak dan status tiket sebelum mencetak lagi.",
          type: "error",
        });
        if (additionTickets) {
          setPrintPhase("sync_failed");
          return;
        }
      }

      try {
        await onSuccess?.();
      } catch {
        setPrintPhase(statusConfirmed && additionTickets ? "refresh_failed" : "sync_failed");
        toast.add({
          title: "Gagal memperbarui detail reservasi",
          description: additionTickets
            ? "Muat ulang riwayat penambahan tiket melalui tombol Coba Lagi."
            : "Periksa hasil cetak dan muat ulang data reservasi sebelum mengirim tiket kembali.",
          type: "error",
        });
        return;
      }

      if (!statusConfirmed || !onSuccess) {
        setPrintPhase(statusConfirmed ? "done" : "sync_failed");
        return;
      }

      setCandidates(null);
      setQuantityInput(null);
      setPrintPhase("idle");
      printLockRef.current = false;
      onClose();
    } finally {
      syncLockRef.current = false;
    }
  };

  const retrySync = async () => {
    if (!canRetrySync || !additionTickets) return;
    await syncPrintedTickets(additionTickets.map(({ id }) => id), printPhase === "refresh_failed");
  };

  const handlePrint = async () => {
    if (printLockRef.current || !canPrint) return;

    // Snapshot batch yang akan dikirim ke printer.
    const payload = [...printerPayload];

    printLockRef.current = true;
    setPrintPhase("checking");

    try {
      await checkPrinterConnection();
    } catch {
      printLockRef.current = false;
      setPrintPhase("idle");
      toast.add({
        title: "Gagal terhubung ke aplikasi printer",
        description:
          "Pastikan aplikasi printer sudah berjalan dan dapat dijangkau, lalu coba lagi.",
        type: "warning",
      });
      return;
    }

    setPrintPhase("sending");
    try {
      await cetakTiket(payload);
    } catch (err) {
      const connectionFailed = !additionTickets && err instanceof PrinterConnectionError;
      if (connectionFailed) {
        printLockRef.current = false;
      }
      setPrintPhase(connectionFailed ? "idle" : "unknown");

      const message =
        err instanceof Error ? err.message : "Request printer gagal.";

      toast.add({
        title: connectionFailed
          ? "Gagal terhubung ke aplikasi printer"
          : "Hasil pengiriman tiket belum dapat dipastikan",
        description: `${message} Periksa antrian printer dan hasil cetak sebelum mencoba kembali.`,
        type: "warning",
      });
      return;
    }

    toast.add({ title: "Tiket dikirim ke printer.", type: additionTickets ? "info" : "success" });
    await syncPrintedTickets(payload.map(({ id }) => id));
  };

  const handleClose = () => {
    if (isBusy || isLoading) return;

    // Pertahankan status batch yang terkunci saat modal ditutup/dibuka.
    if (!printLockRef.current) {
      setCandidates(null);
      setQuantityInput(null);
    }
    onClose();
  };

  const startAutomaticPrint = useEffectEvent(() => {
    if (autoPrintStarted.current) return;
    autoPrintStarted.current = true;
    void handlePrint();
  });

  useEffect(() => {
    if (additionTickets && canPrint) startAutomaticPrint();
  }, [additionTickets, canPrint]);

  const changeQuantity = (value: string) => {
    setCandidates(null);
    setQuantityInput(value);
  };

  return {
    handleClose,
    handlePrint,
    isBusy,
    isLoading,
    canPrint,
    canRetrySync,
    retrySync,
    printPhase,
    candidatesReady,
    candidateCount: printerPayload.length,
    remainingQuantity,
    quantityValue,
    changeQuantity,
    isValidQuantity,
  };
};
