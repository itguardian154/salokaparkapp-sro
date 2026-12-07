import type { FilterDateValue } from "@/components/Filter/filter-date";
import { formatTanggal } from "@/lib/utils";
import { useMemo, useState } from "react";
import { dummyReschedules } from "../data/dummy-reschedules";

type RescheduleFilters = {
  sales: string;
  group: string;
  arrivalDate: FilterDateValue;
  status: string;
};

const initialFilters: RescheduleFilters = {
  sales: "",
  group: "",
  arrivalDate: null,
  status: "",
};

const salesOptions = [...new Set(dummyReschedules.map((row) => row.salesPerson))].sort();
const groupOptions = [...new Set(dummyReschedules.map((row) => row.groupName))].sort();
const statusOptions = [...new Set(dummyReschedules.map((row) => row.status))].map((value) => ({
  value,
  label: value.replaceAll("_", " ").replace(/^./, (letter) => letter.toUpperCase()),
}));

export function useReschedules() {
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(initialFilters);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const { sales, group, arrivalDate, status } = filters;
  const from = arrivalDate?.startDate;
  const to = arrivalDate?.endDate;
  const hasArrivalRange = Boolean(from && to);

  const matchingRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    const fromDate = formatTanggal(from, "YYYY-MM-DD");
    const toDate = formatTanggal(to, "YYYY-MM-DD");

    return dummyReschedules.filter((row) => {
      if (sales && row.salesPerson !== sales) return false;
      if (group && row.groupName !== group) return false;
      if (status && row.status !== status) return false;
      if (hasArrivalRange && (row.arrivalDate < fromDate || row.arrivalDate > toDate)) {
        return false;
      }

      return !query || [row.referenceNumber, row.salesPerson, row.groupName].some(
        (value) => value.toLowerCase().includes(query),
      );
    });
  }, [search, sales, group, status, from, to, hasArrivalRange]);

  const total = matchingRows.length;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(page, lastPage);
  const offset = (currentPage - 1) * pageSize;
  const data = useMemo(
    () => matchingRows.slice(offset, offset + pageSize),
    [matchingRows, offset, pageSize],
  );

  function setFilter<K extends keyof RescheduleFilters>(key: K, value: RescheduleFilters[K]) {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(1);
  }

  return {
    data,
    search,
    filters,
    hasFilters: Boolean(sales || group || status || hasArrivalRange),
    salesOptions,
    groupOptions,
    statusOptions,
    pageSize,
    currentPage,
    lastPage,
    fromPage: total ? offset + 1 : 0,
    toPage: Math.min(offset + pageSize, total),
    total,
    setPage,
    setPageSize: (size: number) => {
      setPage(1);
      setPageSize(size);
    },
    setSearch: (value: string) => {
      setPage(1);
      setSearch(value);
    },
    setFilter,
    resetFilters: () => {
      setPage(1);
      setFilters(initialFilters);
    },
  };
}
