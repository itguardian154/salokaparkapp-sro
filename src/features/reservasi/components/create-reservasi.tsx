import { IR_DEPARTMENT_ID, isIrMerchandiseOrder } from "../event-order/utils/ir-serving-locations";
import { useNavigate } from "react-router-dom";

import {
  FaSearchPlus,
  FaFileInvoice,
  FaPlus,
  FaSave,
} from "react-icons/fa";

import {
  Building2Icon,
  CalendarDays,
  HandCoins,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import { Input } from "@/components/ui/input";
import { Field, FieldLabel } from "@/components/ui/field";

import SearchablePopover from "@/components/searchable-popover";
import TimePicker from "@/components/time-picker";

import DetailActionFooter, {
  type DetailAction,
} from "@/components/detail-page/detail-action-footer";
import DetailPageLayout from "@/components/detail-page/detail-page-ayout";
import DetailSection from "@/components/detail-page/detail-section";

import type {
  InvoiceDetail,
  InvoiceApiRecord,
} from "@/features/invoice/types/invoice";

import DetailOrderTable from "@/features/invoice/components/detail-order-table";
import DetailPaymentTable from "@/features/invoice/components/detail-payment-table";
import PaymentInformation from "@/features/invoice/components/payment-information";

import type { InvoiceOrder } from "@/features/invoice/types/invoice-order";

import { useDepartemen } from "@/features/departemen/hooks/use-departemen";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import CreateEventOrderModal from "../event-order/components/create-event-order";
import EventOrderContent from "../event-order/components/event-order-content";
import ReservasiInvoiceInfo from "./reservasi-invoice-info";
import { mapInvoicePayments } from "../utils/reservasi";

import useCreateReservasi, {
  type InvoiceSearchRecord,
} from "../hooks/use-create-reservasi";

// ==============================
// MAPPING DETAIL PESANAN
// ==============================

const mapInvoiceItemsToOrders = (
  items: InvoiceDetail["items"]
): InvoiceOrder[] =>
  (items ?? []).map((item) => ({
    id: item.id,
    productId: item.product_id ?? 0,
    product: item.product_name,
    description: item.product_description ?? "",
    quantity: Number(item.quantity) || 0,
    compliment:
      item.bonus_quantity !== null &&
        item.bonus_quantity !== undefined
        ? Number(item.bonus_quantity) || 0
        : null,
    unitPrice: Number(item.unit_price) || 0,
    isTicket: Boolean(item.is_ticket),
    discountPrice: Number(item.discount_amount) || 0,
    subtotal: Number(item.subtotal) || 0,
  }));

// ==============================
// MAIN COMPONENT
// ==============================

export default function CreateReservasi() {
  const navigate = useNavigate();
  const canCreateReservasi = hasPermission("sales-order.create");

  // ==============================
  // DEPARTEMEN
  // ==============================

  const {
    departemen,
    searchDepartemen,
    setSearchDepartemen,
    loading: loadingDepartemen,
    error: departemenError,
  } = useDepartemen();

  const departemenOptions = {
    items: departemen,
    search: searchDepartemen,
    onSearchChange: setSearchDepartemen,
    loading: loadingDepartemen,
    error: departemenError,
  };

  // ==============================
  // CREATE RESERVASI HOOK
  // ==============================

  const {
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

    accessTourLeader,
    setAccessTourLeader,
    arrivalType,
    setArrivalType,
    arrivalTime,
    setArrivalTime,

    eventOrders,
    irItems,
    generateLoading,
    openCreateEventOrder,
    editingEventOrderIndex,
    handleAddEventOrder,
    handleEditEventOrder,
    handleSubmitEventOrder,
    handleCloseEventOrderModal,

    submitting,
    handleSubmit,
  } = useCreateReservasi();

  // ==============================
  // DETAIL PESANAN
  // ==============================

  const irOrders = eventOrders.filter((item) => item.department_id === IR_DEPARTMENT_ID);
  const firstIrOrder = irOrders[0];
  const editIrOrder = irOrders.find((item) => Array.isArray(item.serving_locations))
    ?? irOrders.find(isIrMerchandiseOrder)
    ?? firstIrOrder;
  const editingEventOrder = editingEventOrderIndex === null ? null : eventOrders[editingEventOrderIndex];
  const irPackageDrafts = editingEventOrder?.department_id === IR_DEPARTMENT_ID && editingEventOrder.serving_locations
    ? eventOrders.flatMap((order, orderIndex) => {
      if (order.department_id !== IR_DEPARTMENT_ID || !Array.isArray(order.serving_locations)) return [];

      const selected = orderIndex === editingEventOrderIndex;
      return [{ orderIndex, order, selected }];
    })
    : undefined;

  const detailPesanan = selectedInvoice
    ? mapInvoiceItemsToOrders(selectedInvoice.items ?? [])
    : [];

  // ==============================
  // INFORMASI PEMBAYARAN
  // ==============================

  const totalAmount = Number(selectedInvoice?.total_amount ?? 0);
  const paidAmount = Number(selectedInvoice?.paid_amount ?? 0);
  const remainingAmount = Math.max(totalAmount - paidAmount, 0);

  // ==============================
  // FOOTER ACTIONS
  // ==============================

  const actions: DetailAction[] = canCreateReservasi ? [
    {
      id: "save",
      label: submitting ? "Memproses..." : "Simpan",
      icon: <FaSave size={15} />,
      variant: "success",
      mobileColor: "bg-green-600",
      position: "right",
      disabled:
        submitting ||
        invoiceLoading ||
        generateLoading ||
        !selectedInvoice,
      onClick: () => { if (canCreateReservasi) void handleSubmit(); },
    },
  ] : [];

  // ==============================
  // RENDER
  // ==============================

  return (
    <DetailPageLayout
      icon={FaFileInvoice}
      title="Create Reservasi"
      subtitle="Buat reservasi berdasarkan invoice yang sudah tersedia."
      onClose={() => navigate("/reservation")}
      footer={<DetailActionFooter actions={actions} />}
    >
      {/* PILIH INVOICE */}

      <DetailSection
        icon={FaSearchPlus}
        title="Pilih Invoice"
        variant="blue"
      >
        <div className="grid grid-cols-1 gap-4 p-5">
          <Field>
            <FieldLabel>
              Nomor Invoice <span className="text-red-500">*</span>
            </FieldLabel>

            <SearchablePopover<InvoiceApiRecord>
              open={openInvoice}
              onOpenChange={setOpenInvoice}
              search={searchInvoice}
              onSearchChange={setSearchInvoice}
              placeholder={
                searchLoading
                  ? "Memuat daftar invoice..."
                  : "Pilih atau cari nomor invoice"
              }
              selectedLabel={selectedInvoice?.invoice_number ?? null}
              selectedKey={
                selectedInvoice ? String(selectedInvoice.id) : null
              }
              items={invoiceResults}
              getKey={(invoice) => String(invoice.id)}
              renderItem={(invoice) => {
                const record = invoice as InvoiceSearchRecord;

                const status =
                  record.status_label ?? record.status ?? "Done";

                return (
                  <div className="flex w-full items-center justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-white">
                        {invoice.invoice_number}
                      </p>

                      <p className="truncate text-xs text-slate-500">
                        {invoice.customer_name ?? "-"}
                      </p>
                    </div>

                    <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">
                      {status}
                    </span>
                  </div>
                );
              }}
              onSelect={handleSelectInvoice}
              emptyText={
                searchLoading
                  ? "Memuat daftar invoice..."
                  : searchInvoice.trim()
                    ? "Invoice berstatus Done tidak ditemukan."
                    : "Belum ada invoice berstatus Done."
              }
              debounceDelay={400}
            />
          </Field>

          {invoiceLoading && (
            <p className="text-sm text-slate-500">
              Mengambil detail invoice...
            </p>
          )}

          {selectedInvoice && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950/20">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white text-emerald-600 dark:bg-slate-800">
                  <FaFileInvoice size={18} />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-800 dark:text-white">
                    {selectedInvoice.invoice_number}
                  </p>

                  <p className="truncate text-xs text-slate-500">
                    {selectedInvoice.customer_name ?? "-"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">
                  Done
                </span>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={invoiceLoading || generateLoading}
                  onClick={handleChangeInvoice}
                >
                  Ganti
                </Button>
              </div>
            </div>
          )}
        </div>
      </DetailSection>

      {/* DETAIL INVOICE */}

      {selectedInvoice && (
        <>
          <DetailSection
            icon={FaFileInvoice}
            title="Informasi Invoice"
            variant="blue"
          >
            <ReservasiInvoiceInfo invoice={selectedInvoice} showArrivalDate />
          </DetailSection>

          {/* DETAIL PESANAN */}

          <DetailSection
            icon={FaFileInvoice}
            title="Detail Pesanan"
            variant="orange"
          >
            <div className="p-5">
              <DetailOrderTable
                data={detailPesanan}
                hideActions
              />
            </div>
          </DetailSection>

          {/* INFORMASI PEMBAYARAN */}

          <DetailSection
            icon={HandCoins}
            title="Informasi Pembayaran"
            variant="green"
          >
            <div className="p-5">
              <PaymentInformation
                totalAmount={totalAmount}
                paidAmount={paidAmount}
                remainingAmount={remainingAmount}
              />
            </div>

            <div className="p-5">
              <DetailPaymentTable
                data={mapInvoicePayments(selectedInvoice.payments ?? [])}
                hideActions
              />
            </div>
          </DetailSection>

          {/* INFORMASI RESERVASI */}

          <DetailSection
            icon={CalendarDays}
            title="Informasi Reservasi"
            variant="green"
          >
            <div className="grid gap-5 p-5 md:grid-cols-3">
              <Field>
                <FieldLabel>Access Tour Leader</FieldLabel>

                <Input
                  type="number"
                  min="0"
                  step="1"
                  inputMode="numeric"
                  value={accessTourLeader}
                  onChange={(event) =>
                    setAccessTourLeader(event.target.value)
                  }
                  placeholder="Masukkan jumlah"
                />
              </Field>

              <Field>
                <FieldLabel>Jenis Kedatangan</FieldLabel>

                <Select
                  value={arrivalType}
                  onValueChange={(value) =>
                    setArrivalType(value ?? "")
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Pilih jenis kedatangan">
                      {arrivalType === "early"
                        ? "Early"
                        : arrivalType === "normal"
                          ? "Normal"
                          : arrivalType === "late"
                            ? "Late"
                            : undefined}
                    </SelectValue>
                  </SelectTrigger>

                  <SelectContent
                    align="start"
                    alignItemWithTrigger={false}
                  >
                    <SelectItem value="early">Early</SelectItem>
                    <SelectItem value="normal">Normal</SelectItem>
                    <SelectItem value="late">Late</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="reservation-arrival-time">Jam Kedatangan</FieldLabel>
                <TimePicker
                  id="reservation-arrival-time"
                  value={arrivalTime}
                  onChange={setArrivalTime}
                  placeholder="Pilih jam kedatangan"
                />
              </Field>
            </div>
          </DetailSection>

          {/* EVENT ORDER */}

          <DetailSection
            icon={Building2Icon}
            title="Event Order"
            variant="orange"
            action={
              <Button
                type="button"
                variant="primer"
                size="lg"
                disabled={invoiceLoading || generateLoading || submitting}
                onClick={handleAddEventOrder}
              >
                <FaPlus size={16} />
                Tambah Departemen
              </Button>
            }
          >
            <div className="space-y-4 p-5">
              {eventOrders.map((item, index) => item.department_id === IR_DEPARTMENT_ID &&
                item !== firstIrOrder ? null : (
                <EventOrderContent
                  key={index}
                  item={item}
                  irItems={irItems}
                  irOrders={item === firstIrOrder ? irOrders : undefined}
                  onEdit={() => handleEditEventOrder(item === firstIrOrder && editIrOrder ? eventOrders.indexOf(editIrOrder) : index)}
                />
              ))}
            </div>
          </DetailSection>
        </>
      )}

      {/* MODAL EDIT EVENT ORDER */}

      {/* MODAL EDIT EVENT ORDER */}

      <CreateEventOrderModal
        open={openCreateEventOrder}
        onClose={handleCloseEventOrderModal}
        onSubmit={handleSubmitEventOrder}
        submitting={submitting}
        initialData={editingEventOrder}
        departemenOptions={departemenOptions}
        irItems={editingEventOrder ? irItems : undefined}
        irPackageDrafts={irPackageDrafts}
        invoiceItems={(selectedInvoice?.items ?? [])
          .filter(
            (item): item is typeof item & { product_id: number } =>
              typeof item.product_id === "number",
          )
          .map((item) => ({
            id: item.id,
            product_id: item.product_id,
            product_name: item.product_name,
            product_description: item.product_description,
            quantity: item.quantity,
            unit_price: item.unit_price,
            subtotal: item.subtotal,
          }))}
      />
    </DetailPageLayout>
  );
}
