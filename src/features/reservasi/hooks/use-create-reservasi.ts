import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "@/components/ui/toast";
import { getApiErrorMessage } from "@/lib/api-error";

import {
  getInvoices,
  getInvoice,
} from "@/features/invoice/service/invoice-service";

import type {
  InvoiceDetail,
  InvoiceApiRecord,
} from "@/features/invoice/types/invoice";

import {
  createReservasi,
  generateEventOrders,
} from "../service/reservasi-service";

import type {
  CreateReservasi,
  CreateReservasiEventOrder,
  EventOrderPackageRequest,
  EventOrderServingUpdate,
} from "../types/reservasi";
import { isEventOrderRefundEnabled } from "../utils/reservasi";
import { formatIrPackageRequests } from "../event-order/utils/ir-package-requests";
import { useIrOrderItems } from "../event-order/hooks/use-ir-order-items";
import {
  IR_DEPARTMENT_ID,
  isIrMerchandiseOrder,
  mergeGeneratedIrOrders,
} from "../event-order/utils/ir-serving-locations";

export type ReservasiInvoiceDetail = InvoiceDetail & {
  partner_name?: string | null;
  partner_province?: string | null;
  partner_city?: string | null;
  customer_phone?: string | null;
  customer_contact_person?: string | null;
  segment_name?: string | null;
  segment_detail_name?: string | null;
  sub_segment_detail_name?: string | null;
  partner_branch_name?: string | null;
};

export type InvoiceSearchRecord = InvoiceApiRecord & {
  status?: string;
  status_label?: string;
};

export type EventOrderForm = Omit<CreateReservasiEventOrder, "attachments"> & {
  attachments?: (string | File)[] | null;
  packageRequests?: EventOrderPackageRequest[];
};

const getErrorMessage = (error: unknown): string =>
  getApiErrorMessage(error, "Terjadi kesalahan.");

const isInvoiceDone = (invoice: InvoiceApiRecord) => {
  const record = invoice as InvoiceSearchRecord;

  const statuses = [record.status, record.status_label]
    .filter(Boolean)
    .map((value) => String(value).trim().toLowerCase());

  return statuses.includes("done");
};

export default function useCreateReservasi() {
  const navigate = useNavigate();

  // ==============================
  // INVOICE SEARCH
  // ==============================

  const [searchInvoice, setSearchInvoice] = useState("");
  const [invoiceResults, setInvoiceResults] = useState<InvoiceApiRecord[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [openInvoice, setOpenInvoice] = useState(false);

  const [selectedInvoice, setSelectedInvoice] =
    useState<ReservasiInvoiceDetail | null>(null);

  const [invoiceLoading, setInvoiceLoading] = useState(false);

  // ==============================
  // RESERVASI FORM
  // ==============================

  const [accessTourLeader, setAccessTourLeader] = useState("0");
  const [arrivalType, setArrivalType] = useState("");
  const [arrivalTime, setArrivalTime] = useState("");

  // ==============================
  // EVENT ORDER
  // ==============================

  const [eventOrders, setEventOrders] = useState<EventOrderForm[]>([]);
  const irItems = useIrOrderItems(selectedInvoice?.items, eventOrders);
  const [generateLoading, setGenerateLoading] = useState(false);

  const [openCreateEventOrder, setOpenCreateEventOrder] = useState(false);

  const [editingEventOrderIndex, setEditingEventOrderIndex] = useState<
    number | null
  >(null);

  // ==============================
  // SUBMIT
  // ==============================

  const [submitting, setSubmitting] = useState(false);

  // ==============================
  // LOAD INVOICE
  // ==============================

  useEffect(() => {
    if (!openInvoice || selectedInvoice) return;

    const controller = new AbortController();

    const timer = setTimeout(
      async () => {
        try {
          setSearchLoading(true);

          const keyword = searchInvoice.trim();

          const response = await getInvoices(
            {
              page: 1,
              per_page: 10,
              "filter[has_sales_order]": 0,
              ...(keyword ? { "filter[search]": keyword } : {}),
            },
            controller.signal,
          );

          const invoices = response.data ?? [];

          setInvoiceResults(invoices.filter(isInvoiceDone));
        } catch (error) {
          if (!controller.signal.aborted) {
            setInvoiceResults([]);
            toast.add({
              title: "Gagal mencari invoice",
              description: getErrorMessage(error),
              type: "error",
            });
          }
        } finally {
          if (!controller.signal.aborted) {
            setSearchLoading(false);
          }
        }
      },
      searchInvoice.trim() ? 400 : 0,
    );

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [openInvoice, searchInvoice, selectedInvoice]);

  // ==============================
  // RESET RESERVASI FORM
  // ==============================

  const resetReservasiForm = () => {
    setAccessTourLeader("0");
    setArrivalType("");
    setArrivalTime("");

    setEventOrders([]);
    setOpenCreateEventOrder(false);
    setEditingEventOrderIndex(null);
  };

  // ==============================
  // GENERATE EVENT ORDER
  // ==============================

  const loadEventOrders = async (invoiceId: number | string) => {
    try {
      setGenerateLoading(true);

      const generated = await generateEventOrders(Number(invoiceId));
      const orders = generated.event_orders ?? [];

      setEventOrders(
        mergeGeneratedIrOrders(orders).map((item) => ({
          department_id: item.department_id,
          department_name: item.department_name,
          description:
            item.department_id === IR_DEPARTMENT_ID &&
            item.product_id != null &&
            item.product_description?.trim() &&
            item.description?.trim() === item.product_description.trim()
              ? null
              : item.description,
          ...(item.department_id === "DP013" && {
            is_refund: isEventOrderRefundEnabled(item.is_refund) ? 1 : 0,
            refund_amount: item.refund_amount ?? 0,
            refund_description: item.refund_description ?? null,
            refund_bank_name: item.refund_bank_name ?? null,
            refund_bank_branch: item.refund_bank_branch ?? null,
            refund_account_number: item.refund_account_number ?? null,
            refund_account_name: item.refund_account_name ?? null,
            refund_account_phone: item.refund_account_phone ?? null,
          }),
          meal_voucher: Array.isArray(item.meal_voucher)
            ? item.meal_voucher.map((voucher) => ({
                ...voucher,
                quantity: Number(voucher.quantity ?? 0),
              }))
            : (item.meal_voucher ?? null),
          voucher_tour_leader: item.voucher_tour_leader ?? null,
          shopping_voucher: Array.isArray(item.shopping_voucher)
            ? item.shopping_voucher
            : [],
          product_id: item.product_id ?? null,
          product_code: item.product_code ?? null,
          product_description: item.product_description ?? null,
          serving_locations:
            item.department_id === IR_DEPARTMENT_ID
              ? (item.serving_locations ?? null)
              : null,
          quantity: item.quantity ?? null,
          unit_price: item.unit_price ?? null,
          total_price: item.total_price ?? null,
          status: item.status,
          status_label: item.status_label,

          // Data attachment dari API tetap dipertahankan.
          attachments: Array.isArray(item.attachments) ? item.attachments : [],

          sub_department_id: null,
          sub_department_name: null,
          location_id: null,
          location_detail: null,
          ticket_print_date: null,
          serving_time: isIrMerchandiseOrder(item) ? null : item.serving_time ?? null,
          serving_location: null,
          serving_type: null,
          start_at: null,
          end_at: null,
        })),
      );
    } finally {
      setGenerateLoading(false);
    }
  };

  // ==============================
  // SELECT INVOICE
  // ==============================

  const handleSelectInvoice = async (invoice: InvoiceApiRecord) => {
    try {
      setInvoiceLoading(true);
      setOpenInvoice(false);

      resetReservasiForm();

      const detail = await getInvoice(String(invoice.id));

      const reservasiDetail = detail as ReservasiInvoiceDetail;

      setSelectedInvoice(reservasiDetail);
      setSearchInvoice(reservasiDetail.invoice_number ?? "");

      await loadEventOrders(reservasiDetail.id).catch((error: unknown) => {
        toast.add({
          title: "Gagal membuat Event Order",
          description: getErrorMessage(error),
          type: "error",
        });
      });
    } catch (error) {
      toast.add({
        title: "Gagal memuat detail invoice",
        description: getErrorMessage(error),
        type: "error",
      });
    } finally {
      setInvoiceLoading(false);
    }
  };

  // ==============================
  // CHANGE INVOICE
  // ==============================

  const handleChangeInvoice = () => {
    setSelectedInvoice(null);
    setSearchInvoice("");
    setInvoiceResults([]);
    setOpenInvoice(false);

    resetReservasiForm();
  };

  // ==============================
  // EVENT ORDER HANDLERS
  // ==============================

  const handleAddEventOrder = () => {
    setEditingEventOrderIndex(null);
    setOpenCreateEventOrder(true);
  };

  const handleEditEventOrder = (index: number) => {
    setEditingEventOrderIndex(index);
    setOpenCreateEventOrder(true);
  };

  const handleSubmitEventOrder = async (
    payload: EventOrderForm,
    attachments: File[] = [],
    servingUpdates: EventOrderServingUpdate[] = [],
  ): Promise<void> => {
    const payloadAttachments = payload.attachments ?? [];

    // Utamakan File dari payload.
    // Jika kosong, gunakan File dari parameter modal.
    const selectedFiles = payloadAttachments.filter(
      (item): item is File => item instanceof File,
    );

    const updatedEventOrder: EventOrderForm = {
      ...payload,
      attachments: selectedFiles.length > 0 ? selectedFiles : attachments,
    };

    if (editingEventOrderIndex === null) {
      setEventOrders((prev) => [...prev, updatedEventOrder]);
    } else {
      const servingByIndex = new Map(
        servingUpdates.map(({ orderIndex, ...changes }) => [
          orderIndex,
          changes,
        ]),
      );
      setEventOrders((prev) =>
        prev.map((item, index) => {
          if (index === editingEventOrderIndex) return updatedEventOrder;

          const serving = servingByIndex.get(index);
          return serving ? { ...item, ...serving } : item;
        }),
      );
    }

    setOpenCreateEventOrder(false);
    setEditingEventOrderIndex(null);
  };

  const handleCloseEventOrderModal = () => {
    setOpenCreateEventOrder(false);
    setEditingEventOrderIndex(null);
  };

  // ==============================
  // SUBMIT RESERVASI
  // ==============================

  const handleSubmit = async () => {
    if (submitting) return;

    if (!selectedInvoice) {
      toast.add({
        title: "Silakan pilih invoice terlebih dahulu.",
        type: "warning",
      });
      return;
    }

    if (!arrivalType.trim()) {
      toast.add({ title: "Arrival Type wajib diisi.", type: "warning" });
      return;
    }

    if (!arrivalTime) {
      toast.add({ title: "Arrival Time wajib diisi.", type: "warning" });
      return;
    }

    if (eventOrders.length === 0) {
      toast.add({
        title: "Minimal harus ada satu Event Order.",
        type: "warning",
      });
      return;
    }

    const payload: CreateReservasi = {
      invoice_id: selectedInvoice.id,

      event_orders: eventOrders.map(({ packageRequests, ...order }) => {
        if (!packageRequests?.length) return order;

        return {
          ...order,
          description: [
            order.description,
            formatIrPackageRequests(packageRequests),
          ]
            .filter(Boolean)
            .join("\n\n"),
        };
      }),

      access_tour_leader: Number(accessTourLeader) || 0,
      arrival_type: arrivalType,
      arrival_time: arrivalTime,
    };

    try {
      setSubmitting(true);

      const result = await createReservasi(payload);

      toast.add({
        title: "Reservasi berhasil dibuat.",
        type: "success",
      });

      navigate(`/reservation/detail/${result.id}`, {
        replace: true,
      });
    } catch (error) {
      toast.add({
        title: "Reservasi gagal dibuat",
        description: getErrorMessage(error),
        type: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return {
    // Invoice
    searchInvoice,
    setSearchInvoice,
    invoiceResults,
    searchLoading,
    openInvoice,
    setOpenInvoice,
    selectedInvoice,
    invoiceLoading,
    handleSelectInvoice,
    handleChangeInvoice,

    // Reservasi form
    accessTourLeader,
    setAccessTourLeader,
    arrivalType,
    setArrivalType,
    arrivalTime,
    setArrivalTime,

    // Event Order
    eventOrders,
    irItems,
    generateLoading,
    openCreateEventOrder,
    editingEventOrderIndex,
    handleAddEventOrder,
    handleEditEventOrder,
    handleSubmitEventOrder,
    handleCloseEventOrderModal,

    // Submit
    submitting,
    handleSubmit,

    // Reset
    resetReservasiForm,
  };
}
