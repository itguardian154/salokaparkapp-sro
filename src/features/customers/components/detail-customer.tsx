import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import ActivitySheet from "@/components/activity/activity-sheet";
import type { ActivityItemData } from "@/components/activity/activity-item";
import DetailPageLayout from "@/components/detail-page/detail-page-ayout";
import DetailSection from "@/components/detail-page/detail-section";

import { FaUsers } from "react-icons/fa";
import { MdWorkHistory } from "react-icons/md";
import { Building2, ChevronDown, ListClock, ReceiptText } from "lucide-react";
import { Button } from "@/components/ui/button";

import type { CustomerDetail } from "../types/customer";
import { getReservasi } from "@/features/reservasi/service/reservasi-service";
import type { ReservasiApiRecord } from "@/features/reservasi/types/reservasi";
import { formatRupiah, formatTanggal } from "@/lib/utils";
import { ReservasiStatusBadge } from "@/features/reservasi/components/reservasi-badges";

type DetailCustomerProps = {
  open: boolean;
  customer: CustomerDetail | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
};

type InfoItemProps = {
  label: string;
  value: ReactNode;
};

const InfoItem = ({ label, value }: InfoItemProps) => (
  <div className="space-y-1">
    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
      {label}
    </p>

    <div className="mt-1 wrap-break-word text-sm font-semibold leading-relaxed text-slate-700 dark:text-slate-200">
      {value ?? "-"}
    </div>
  </div>
);

// Riwayat Reservasi Start
const CustomerReservationHistory = ({ customerId }: { customerId: number }) => {
  const [reservations, setReservations] = useState<ReservasiApiRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    const fetchReservations = async () => {
      setLoading(true);
      setError(false);

      try {
        const records: ReservasiApiRecord[] = [];
        let lastPage = 1;

        for (let page = 1; page <= lastPage; page += 1) {
          const response = await getReservasi(
            { page, per_page: 100, "filter[customer_id]": String(customerId) },
            controller.signal,
          );
          if (controller.signal.aborted) return;

          records.push(
            ...response.data.filter(
              (record) => record.customer_id === customerId,
            ),
          );
          lastPage = response.meta.last_page;
        }

        setReservations(records);
      } catch {
        if (!controller.signal.aborted) setError(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void fetchReservations();
    return () => controller.abort();
  }, [customerId]);

  return (
    <DetailSection
      icon={ListClock}
      title="Riwayat Reservasi"
      variant="orange"
      action={!loading && !error ? <span className="text-sm text-slate-500">{reservations.length} reservasi</span> : undefined}
    >
      {loading || error || reservations.length === 0 ? (
        <p
          role={error ? "alert" : undefined}
          className={`p-5 text-center text-sm ${error ? "text-red-600" : "text-slate-500"}`}
        >
          {loading
            ? "Memuat riwayat reservasi..."
            : error
              ? "Gagal memuat riwayat reservasi."
              : "Belum ada riwayat reservasi."}
        </p>
      ) : (
        <ol className="p-5 sm:p-7">
          {reservations.map((reservation) => (
            <li
              key={reservation.id}
              className="relative flex items-start gap-4 pb-7 last:pb-0 before:absolute before:top-10 before:bottom-0 before:left-5 before:w-px before:bg-slate-200 last:before:hidden dark:before:bg-slate-700"
            >
              <div className="relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-sky-100 text-sky-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300">
                <ReceiptText size={18} />
              </div>

              <details className="group min-w-0 flex-1 pt-0.5">
                <summary className="flex cursor-pointer list-none flex-col gap-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-500 md:flex-row md:items-start md:justify-between md:gap-6 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0 flex-1 space-y-0">
                    <span className="block wrap-anywhere font-mono text-md font-semibold tracking-tight text-blue-600 dark:text-blue-500 hover:underline">
                      {reservation.sales_order_number || "-"}
                    </span>
                    <span className="block text-sm text-slate-500 dark:text-slate-400">
                      Tanggal Kedatangan {formatTanggal(reservation.arrival_date)}
                    </span>
                  </span>
                  <span className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2 md:flex-nowrap">
                    <span className="min-w-0 wrap-anywhere rounded-full border border-slate-200 bg-primer-20 text-primer-80 px-2.5 py-0.5 text-xs dark:border-slate-700 dark:text-slate-300">
                      {reservation.invoice_number || "-"}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-slate-500 group-hover:text-slate-600 dark:text-slate-400 dark:group-hover:text-orange-400">
                      <span>Detail</span>
                      <ChevronDown
                        size={15}
                        className="transition-transform group-open:rotate-180"
                      />
                    </span>
                  </span>
                </summary>
                <div className="mt-4 grid grid-cols-1 gap-4 rounded-lg border border-slate-100 bg-slate-50/60 p-4 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800 dark:bg-slate-800/30">
                  <InfoItem label="Agen/Travel" value={reservation.partner_name} />
                  <InfoItem
                    label="Sales"
                    value={
                      reservation.sales_person?.name ??
                      reservation.sales_person_name
                    }
                  />
                   <InfoItem label="Status Reservasi" value={
                                                                       <ReservasiStatusBadge
                                                                           status={reservation.status}
                                                                           label={reservation.status_label}
                                                                           className="font-semibold"
                                                                       />
                                                                   } />
                  <InfoItem
                    label="Total Dibayar"
                    value={formatRupiah(reservation.paid_amount)}
                  />
                  <InfoItem
                    label="Total Tiket"
                    value={
                      reservation.total_ticket_count == null
                        ? "-"
                        : `${reservation.total_ticket_count} Tiket`
                    }
                  />
                </div>
              </details>
            </li>
          ))}
        </ol>
      )}
    </DetailSection>
  );
};
// Riwayat Reservasi End

const DetailCustomer = ({
  open,
  customer,
  loading,
  error,
  onClose,
}: DetailCustomerProps) => {
  const [openActivity, setOpenActivity] = useState(false);

  const activityLogs = useMemo<ActivityItemData[]>(
    () =>
      (customer?.activities ?? []).map((activity) => ({
        id: activity.id,
        primaryText: activity.user?.name ?? "System",
        secondaryText: activity.description,
        occurredAt: activity.created_at,
        occurredAtLabel: activity.created_at_human,
        changes: activity.changes ?? {},
        action: activity.event,
        detailText:
          activity.event?.toLowerCase() === "created"
            ? "Data Customer berhasil ditambahkan."
            : undefined,
      })),
    [customer?.activities],
  );

  if (!open) return null;
  return (
    <>
      <DetailPageLayout
        icon={FaUsers}
        title="Detail Customer"
        subtitle={customer?.name ?? "Detail data customer"}
        onClose={onClose}
      >
        <DetailSection
          icon={Building2}
          title="Informasi Customer"
          variant="blue"
          action={(
            <Button
              onClick={() => setOpenActivity(true)}
              variant="amberBorder"
              size="lg"
              className="bg-white/90 shadow-sm backdrop-blur transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <MdWorkHistory size={16} />
              Log Aktivitas
            </Button>
          )}
        >
          <div className="p-5">
            {loading ? (
              <p className="py-8 text-center text-sm text-slate-500">
                Memuat detail customer...
              </p>
            ) : error ? (
              <p role="alert" className="py-8 text-center text-sm text-red-600">
                {error}
              </p>
            ) : customer ? (
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
                <InfoItem label="Nama Customer" value={customer.name} />

                <InfoItem label="WhatsApp Customer" value={customer.phone} />

                <InfoItem label="Email Customer" value={customer.email} />

                <InfoItem label="Nama PIC" value={customer.contact_person} />

                <InfoItem label="Segment" value={customer.segment?.name} />
                {customer.segment?.name == "Edukasi" ||
                customer.segment?.name == "Corporate" ? (
                  <>
                    <InfoItem
                      label={
                        customer.segment?.name == "Edukasi"
                          ? "Jenis"
                          : customer.segment?.name == "Corporate"
                            ? "Bidang Usaha"
                            : ""
                      }
                      value={customer.segment_detail?.name}
                    />

                    <InfoItem
                      label={
                        customer.segment?.name == "Edukasi"
                          ? "Jenjang"
                          : customer.segment?.name == "Corporate"
                            ? "Jenis Usaha"
                            : ""
                      }
                      value={customer.sub_segment_detail?.name}
                    />
                  </>
                ) : null}

                {customer.segment?.name == "Edukasi" ? (
                  <InfoItem
                    label={customer.segment?.name == "Edukasi" ? "Status" : ""}
                    value={customer.segment_option?.name}
                  />
                ) : null}

                <InfoItem label="Provinsi" value={customer.province_name} />

                <InfoItem label="Kota/Kabupaten" value={customer.city_name} />

                <InfoItem
                  label="Status Customer"
                  value={
                    <Badge variant={customer.is_active ? "success" : "warning"}>
                      {customer.is_active ? "Aktif" : "Nonaktif"}
                    </Badge>
                  }
                />
              </div>
            ) : null}
          </div>
        </DetailSection>

        {customer && !loading && !error ? (
          <CustomerReservationHistory
            key={customer.id}
            customerId={customer.id}
          />
        ) : (
          <DetailSection icon={ListClock} title="Riwayat Reservasi" variant="orange">
            <p className="p-5 text-center text-sm text-slate-500">
              {loading
                ? "Memuat riwayat reservasi..."
                : "Riwayat reservasi tidak tersedia."}
            </p>
          </DetailSection>
        )}
      </DetailPageLayout>

      <ActivitySheet
        open={openActivity}
        onOpenChange={setOpenActivity}
        data={activityLogs}
      />
    </>
  );
};

export default DetailCustomer;
