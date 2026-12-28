import type { DateRange } from "react-day-picker";
import { getDashboardSales } from "../service/dashboard-sales-service";
import useDashboardDateRange from "./use-dashboard-date-range";

export default function useDashboardSales(dateRange: DateRange | undefined) {
  return useDashboardDateRange(dateRange, getDashboardSales, "Gagal memuat data Sales.");
}
