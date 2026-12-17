import axios from "axios";
import { useState } from "react";
import Swal from "sweetalert2";
import { toast } from "@/components/ui/toast";
type ConfirmationRequest = {
  label: string;
  text: string;
  submit: () => Promise<{ message?: string }>;
};

const inFlight = new Set<number>();

const useConfirmationRequest = (onSuccess: () => void) => {
  const [pendingIds, setPendingIds] = useState<ReadonlySet<number>>(new Set());

  const confirm = async (
    id: number,
    { label, text, submit }: ConfirmationRequest,
  ) => {
    if (inFlight.has(id) || Swal.isVisible()) return;

    inFlight.add(id);

    try {
      const result = await Swal.fire({
        title: `Konfirmasi`,
        text,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Ya, Konfirmasi",
        confirmButtonColor: "#107254",
        cancelButtonText: "Cancel",
        cancelButtonColor: "var(--color-red-500)",
        reverseButtons: true,
      });
      if (!result.isConfirmed) return;

      setPendingIds((current) => new Set(current).add(id));
      const response = await submit();
      toast.add({
        title: "Konfirmasi berhasil",
        description: response?.message || `Konfirmasi ${label} berhasil.`,
        type: "success",
        timeout: 5000,
      });
      onSuccess();
    } catch (error) {
      const message = axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message ?? error.message
        : error instanceof Error
          ? error.message
          : undefined;

      toast.add({
        title: `Konfirmasi ${label} gagal`,
        description: message || "Terjadi kesalahan saat memproses konfirmasi.",
        type: "error",
        timeout: 5000,
      });
    } finally {
      inFlight.delete(id);
      setPendingIds((current) => {
        if (!current.has(id)) return current;
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  };

  return { confirm, pendingIds };
};

export default useConfirmationRequest;
