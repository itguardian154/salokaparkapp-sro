
import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { toast } from "@/components/ui/toast";

import { getReservasiDetail } from "../service/reservasi-service";

import type { ReservasiDetail } from "../types/reservasi";
import type { InvoicePayment } from "@/features/invoice/types/invoice";

export type ReservasiDetailView = Omit<ReservasiDetail, "payments"> & {
    booking_type?: string | null;
    payment_status?: string | null;
    segment_option_id?: number | null;
    segment_option_name?: string | null;
    total_ticket_count?: number | null;
    payments?: InvoicePayment[];
    invoice?: {
        id: number;
        invoice_number: string;
        invoice_date?: string | null;
        total_amount?: number | string | null;
        paid_amount?: number | string | null;
        remaining_amount?: number | string | null;
        payments?: InvoicePayment[];
    } | null;
};

export const useDetailReservasi = (id?: string) => {
    const [detail, setDetail] = useState<ReservasiDetailView | null>(null);
    const [loading, setLoading] = useState(true);

    const refreshDetail = useCallback(async (signal?: AbortSignal) => {
        if (!id) throw new Error("ID reservasi tidak ditemukan.");

        const response = await getReservasiDetail(id, signal);
        if (!signal?.aborted) {
            setDetail(response as ReservasiDetailView);
        }
    }, [id]);

    useEffect(() => {
        if (!id) {
            setDetail(null);
            setLoading(false);
            return;
        }

        const controller = new AbortController();

        const fetchDetail = async () => {
            try {
                setLoading(true);
                setDetail(null);
                await refreshDetail(controller.signal);
            } catch (err) {
                if (axios.isCancel(err) || controller.signal.aborted) {
                    return;
                }

                console.error("Gagal mengambil detail reservasi:", err);

                const message = axios.isAxiosError(err) ? err.response?.data?.message : undefined;
                toast.add({
                    title: "Gagal memuat detail reservasi",
                    description: typeof message === "string"
                        ? message
                        : err instanceof Error ? err.message : undefined,
                    type: "error",
                });
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        fetchDetail();

        return () => {
            controller.abort();
        };
    }, [id, refreshDetail]);

    return {
        detail,
        setDetail,
        loading,
        refreshDetail,
    };
};
