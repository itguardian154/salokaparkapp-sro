import {
  Building2,
  ChevronDown,
  Clock3,
  Layers,
  List,
  MapPin,
  Utensils,
} from "lucide-react";
import TablePagination from "@/components/data-table/table-pagination";
import { formatDateTime } from "@/lib/utils";
import type useEventOrders from "../hooks/use-event-orders";
import type { EventOrderFnbSummary } from "../types/event-order";
import EventOrderFilterBar from "./event-order-filters";
import { FaBowlFood } from "react-icons/fa6";

const surface =
  "rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800";
const emerald =
  "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300";
const muted = "text-slate-600 dark:text-slate-300";
const portion = (quantity: number) =>
  `${quantity.toLocaleString("id-ID")} Porsi`;

export default function EventOrderFnb({
  orders,
}: {
  orders: ReturnType<typeof useEventOrders>;
}) {
  const { fnbSummary, loadingData, error } = orders;

  return (
    <section className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 text-slate-900 dark:text-slate-100">
      <div
        className={`${surface} flex min-h-0 flex-1 flex-col overflow-hidden`}
      >
        <header
          className={`flex shrink-0 flex-col gap-4 px-5 py-4 md:flex-row md:items-center md:justify-between`}
        >
          <div className="flex min-w-0 items-center gap-3 sm:gap-5">
            <span
              className={`${emerald} grid size-8 shrink-0 place-items-center rounded-xl sm:size-11`}
            >
              <Utensils
                className="h-4 w-4 text-emerald-500"
                aria-hidden="true"
              />
            </span>
            <div className="min-w-0">
              <h1 className="text-lg font-bold text-slate-800 dark:text-white">
                Menu &amp; Detail Penyajian
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ringkasan menu dan detail penyajiannya
              </p>
            </div>
          </div>
          <div className="w-full shrink-0 md:w-72 lg:w-80">
            <EventOrderFilterBar
              filters={orders.filters}
              onChange={orders.updateFilters}
              onReset={orders.resetFilters}
            />
          </div>
        </header>
        <div className="shrink-0 border-b border-slate-100 px-4 py-2 dark:border-slate-700">
          <TablePagination
            itemPerPage={orders.itemPerPage}
            setItemPerPage={orders.setItemPerPage}
            currentPage={orders.currentPage}
            lastPage={orders.lastPage}
            fromPage={orders.fromPage}
            toPage={orders.toPage}
            totalData={orders.totalData}
            onPrev={orders.handlePrevPage}
            onNext={orders.handleNextPage}
          />
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-2 sm:p-3">
          {error ? (
            <p
              role="alert"
              className="p-4 text-sm text-red-600 dark:text-red-400"
            >
              {error}
            </p>
          ) : loadingData ? (
            <p role="status" className={`${muted} p-6 text-center text-sm`}>
              Memuat ringkasan FNB...
            </p>
          ) : fnbSummary.length === 0 ? (
            <p className={`${muted} p-6 text-center text-sm`}>
              Belum ada data FNB.
            </p>
          ) : (
            fnbSummary.map((menu) => (
              <MenuCard key={menu.product_id} menu={menu} />
            ))
          )}
        </div>
      </div>
    </section>
  );
}

function MenuCard({ menu }: { menu: EventOrderFnbSummary }) {
  return (
    <details
      open
      className={`group ${surface} border-l-[3px] border-l-emerald-500 dark:border-l-emerald-500`}
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl p-3 focus-visible:outline-2 focus-visible:outline-emerald-600 sm:gap-5 sm:px-5 sm:py-3 [&::-webkit-details-marker]:hidden">
        <span
          className={`${emerald} grid size-8 shrink-0 place-items-center rounded-xl sm:size-11`}
        >
          <FaBowlFood size={20} aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="wrap-break-word text-lg font-bold text-slate-800 dark:text-white">
            {menu.menu_name}
          </h2>
          <p className={`${muted} text-xs text-slate-500 dark:text-slate-400`}>
            Total Porsi untuk menu ini
          </p>
        </div>
        <span
          className={`${emerald} flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-bold tabular-nums sm:px-3 sm:text-md`}
        >
          <Layers size={15} aria-hidden="true" className="hidden sm:block" />
          {portion(menu.total_quantity)}
        </span>
        <ChevronDown
          size={19}
          className="shrink-0 transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>

      <div className="space-y-2 px-4 pb-4 sm:px-5 sm:pb-5">
        <div className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-900/40">
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <List size={18} aria-hidden="true" />
            Detail Penyajian
          </h3>
          <span className="shrink-0 rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold dark:bg-slate-700">
            {menu.details.length} Penyajian
          </span>
        </div>
        {menu.details.length === 0 ? (
          <p className={`${muted} px-3 py-2 text-sm`}>
            Belum ada detail penyajian.
          </p>
        ) : (
          <ul className="space-y-2">
            {menu.details.map((detail) => (
              <ServingCard key={detail.event_order_id} detail={detail} />
            ))}
          </ul>
        )}
      </div>
    </details>
  );
}

function ServingCard({
  detail,
}: {
  detail: EventOrderFnbSummary["details"][number];
}) {
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 rounded-xl border border-slate-200 p-3 sm:gap-x-4 sm:p-4 dark:border-slate-700">
      <span
        className={`bg-sekunder-20 text-sekunder-60 row-span-2 grid size-9 place-items-center rounded-full sm:size-12`}
      >
        <Building2 size={20} aria-hidden="true" />
      </span>
      <p className="self-center wrap-break-word text-sm font-bold sm:text-md">
        {detail.group_name || "Nama grup tidak tersedia"}
      </p>
      <span
        className={`${emerald} rounded-full px-2 py-1.5 text-xs font-bold tabular-nums`}
      >
        {portion(detail.quantity)}
      </span>

      <div className={`${muted} col-span-3 mt-3 space-y-3 text-xs sm:text-sm sm:col-span-2 sm:col-start-2`}>
        {detail.serving_locations.length === 0 && (
          <p className="flex items-center gap-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-900/40">
            <MapPin size={15} aria-hidden="true" />
            Lokasi belum ditentukan
          </p>
        )}
        {detail.serving_locations.map((location, index) => (
          <div
            key={index}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-b border-slate-100 pb-3 text-xs sm:text-sm dark:border-slate-700 sm:col-span-2 sm:col-start-2"
          >
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="flex items-start gap-2 wrap-break-word font-semibold text-slate-800 dark:text-slate-100">
                  <MapPin
                    size={15}
                    className="mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  {location.location_name || "Lokasi belum ditentukan"}
              </p>
              {location.location_detail && (
                <p className="flex items-start gap-2 wrap-break-word text-slate-500 dark:text-slate-400">
                    <Layers
                      size={15}
                      className="mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    {location.location_detail}
                </p>
              )}
            </div>
            {location.serving_type && (
              <div className="flex shrink-0 items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">Tipe Penyajian</span>
                <span className="rounded-full bg-slate-200 px-2.5 py-1 font-semibold text-slate-900 dark:bg-slate-700 dark:text-slate-100">
                  {location.serving_type}
                </span>
              </div>
            )}
          </div>
        ))}
        {(detail.start_at || detail.end_at) && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg bg-amber-50 px-3 py-2.5 text-slate-700 dark:bg-amber-950/30 dark:text-slate-200">
            <span className="flex items-center gap-2 font-semibold">
              <Clock3 size={15} aria-hidden="true" />
              Waktu Penyajian
            </span>
            {detail.start_at && (
              <span>Mulai {formatDateTime(detail.start_at, "DD MMM YYYY, HH:mm")}</span>
            )}
            {detail.end_at && (
              <span>Selesai {formatDateTime(detail.end_at, "DD MMM YYYY, HH:mm")}</span>
            )}
            </div>
        )}
      </div>
    </li>
  );
}
