import { useRef, useState } from "react";
import { toast } from "@/components/ui/toast";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import { createTickets } from "../service/tiket-service";
import { getTicketErrorMessage, getTicketResponseErrorMessage } from "../utils/ticket-error";

export interface UseBuatTiketOptions {
  salesOrderId: number;
  remainingTickets: number;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

export function useBuatTiket({ salesOrderId, remainingTickets, onClose, onSuccess }: UseBuatTiketOptions) {
  const canCreateTicket = hasPermission("sales-order-ticket.create");
  const [quantity, setQuantity] = useState(String(remainingTickets));
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const submitLock = useRef(false);
  const parsedQuantity = Number(quantity);

  const handleClose = () => {
    if (!submitLock.current) onClose();
  };

  const handleSubmit = () => {
    if (!canCreateTicket || submitLock.current) return;
    if (!Number.isInteger(parsedQuantity) || parsedQuantity <= 0) {
      toast.add({ title: "Jumlah tiket harus berupa angka bulat lebih dari 0.", type: "warning" });
      return;
    }
    if (parsedQuantity > remainingTickets) {
      toast.add({
        title: "Jumlah tiket melebihi batas",
        description: "Sisa tiket yang dapat dibuat: " + remainingTickets.toLocaleString("id-ID") + " tiket.",
        type: "warning",
      });
      return;
    }
    setShowConfirmation(true);
  };

  const handleConfirmCreate = async () => {
    if (!canCreateTicket || submitLock.current || !showConfirmation) return;

    submitLock.current = true;
    setLoading(true);
    try {
      try {
        const response = await createTickets(salesOrderId, { quantity: parsedQuantity });
        if (!response?.data?.sales_order_id) {
          throw new Error(getTicketResponseErrorMessage(response, "Pembuatan tiket belum terkonfirmasi."));
        }
      } catch (error) {
        setShowConfirmation(false);
        toast.add({
          title: "Gagal membuat tiket",
          description: getTicketErrorMessage(error, "Pembuatan tiket belum berhasil."),
          type: "error",
        });
        return;
      }

      toast.add({ title: "Tiket berhasil dibuat.", type: "success" });
      try {
        await onSuccess();
      } catch {
        toast.add({
          title: "Gagal memperbarui detail reservasi",
          description: "Muat ulang halaman untuk melihat jumlah tiket terbaru sebelum membuat tiket lagi.",
          type: "error",
        });
      } finally {
        onClose();
      }
    } finally {
      submitLock.current = false;
      setLoading(false);
    }
  };

  return {
    canCreateTicket,
    quantity,
    setQuantity,
    parsedQuantity,
    showConfirmation,
    setShowConfirmation,
    loading,
    handleClose,
    handleSubmit,
    handleConfirmCreate,
  };
}
