import dayjs from "dayjs";
import { useState } from "react";
import FilterBar from "@/components/Filter/filter-bar";
import FilterDate, { type FilterDateValue } from "@/components/Filter/filter-date";
import FilterSelect from "@/components/Filter/filter-select";
import SearchablePopover from "@/components/searchable-popover";
import useMasterKategoriProduk from "@/features/master/kategori-produk/hooks/use-master-kategori";
import useReservasi from "@/features/reservasi/hooks/use-reservasi";
import type { EventOrderFilters } from "../types/event-order";

const statusOptions = [
  { value: "pending", label: "Pending" },
  { value: "waiting_department_approval", label: "Menunggu Persetujuan Departemen" },
  { value: "completed", label: "Selesai" },
];

type Props = {
  filters: EventOrderFilters;
  onChange: (changes: EventOrderFilters) => void;
  onReset: () => void;
};

export default function EventOrderFilterBar({ filters, onChange, onReset }: Props) {
  const [salesOrderOpen, setSalesOrderOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [salesOrderLabel, setSalesOrderLabel] = useState("");
  const [categoryLabel, setCategoryLabel] = useState("");
  const [dateRange, setDateRange] = useState<FilterDateValue>(null);
  const {
    dataReservasi,
    loadingData: loadingSalesOrders,
    loadFailed: salesOrdersFailed,
    searchData: salesOrderSearch,
    setSearchData: setSalesOrderSearch,
  } = useReservasi();
  const {
    dataMasterKategoriProduk,
    loadingData: loadingCategories,
    error: categoryError,
    searchData: categorySearch,
    setSearchData: setCategorySearch,
  } = useMasterKategoriProduk();

  const resetFilters = () => {
    setSalesOrderLabel("");
    setCategoryLabel("");
    setSalesOrderSearch("");
    setCategorySearch("");
    setDateRange(null);
    onReset();
  };

  const changeDateRange = (range: FilterDateValue) => {
    setDateRange(range);
    const startDate = range?.startDate;
    const endDate = range?.endDate;

    if (!startDate && !endDate) {
      onChange({ "filter[date_from]": undefined, "filter[date_to]": undefined });
    } else if (startDate && endDate && startDate <= endDate) {
      onChange({
        "filter[date_from]": dayjs(startDate).startOf("day").toISOString(),
        "filter[date_to]": dayjs(endDate).endOf("day").toISOString(),
      });
    }
  };

  return (
    <FilterBar
      search={filters["filter[search]"] ?? ""}
      onSearchChange={(search) => onChange({ "filter[search]": search || undefined })}
      active={Object.values(filters).some(Boolean)}
      onReset={resetFilters}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FilterSelect
          label="Status"
          placeholder="Semua status"
          value={filters["filter[status]"] ?? ""}
          onChange={(status) => onChange({ "filter[status]": status || undefined })}
          options={statusOptions}
        />
        <div className="space-y-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-200">
            Sales Order
          </span>
          <SearchablePopover
            open={salesOrderOpen}
            onOpenChange={setSalesOrderOpen}
            search={salesOrderSearch}
            onSearchChange={setSalesOrderSearch}
            placeholder="Pilih Sales Order"
            selectedKey={filters["filter[sales_order_id]"]?.toString()}
            selectedLabel={salesOrderLabel}
            items={loadingSalesOrders ? [] : dataReservasi}
            emptyText={
              loadingSalesOrders
                ? "Memuat Sales Order..."
                : salesOrdersFailed
                  ? "Sales Order gagal dimuat."
                  : "Sales Order tidak ditemukan."
            }
            getKey={(order) => String(order.id)}
            renderItem={(order) => order.sales_order_number}
            onSelect={(order) => {
              onChange({ "filter[sales_order_id]": order.id });
              setSalesOrderLabel(order.sales_order_number);
              setSalesOrderOpen(false);
            }}
          />
        </div>
        <div className="space-y-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-200">
            Kategori Produk
          </span>
          <SearchablePopover
            open={categoryOpen}
            onOpenChange={setCategoryOpen}
            search={categorySearch}
            onSearchChange={setCategorySearch}
            placeholder="Pilih kategori produk"
            selectedKey={filters["filter[product_category_id]"]?.toString()}
            selectedLabel={categoryLabel}
            items={loadingCategories ? [] : dataMasterKategoriProduk}
            emptyText={
              loadingCategories
                ? "Memuat kategori produk..."
                : categoryError ?? "Kategori produk tidak ditemukan."
            }
            getKey={(category) => String(category.id)}
            renderItem={(category) => category.name}
            onSelect={(category) => {
              onChange({ "filter[product_category_id]": category.id });
              setCategoryLabel(category.name);
              setCategoryOpen(false);
            }}
          />
        </div>
        <FilterDate label="Rentang Tanggal" value={dateRange} onChange={changeDateRange} useRange />
      </div>
    </FilterBar>
  );
}
