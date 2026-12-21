import DateRangePicker from "@/components/date-range-picker";
import { FilterPopover } from "@/components/Filter/filter-bar";
import FilterSelect from "@/components/Filter/filter-select";
import MobileFloatingActionButton from "@/components/mobile-floating-action-button";
import { Button } from "@/components/ui/button";
import { PopoverTrigger } from "@/components/ui/popover";
import { useIsMobile } from "@/hooks/use-mobile";
import { Loader2 } from "lucide-react";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { FaDownload } from "react-icons/fa6";
import { useExportInvoice } from "../hooks/use-export-invoice";
import { toLocalDateString } from "../utils/invoice-form-utils";

function getTodayRange(): DateRange {
  const today = new Date();
  return { from: today, to: today };
}

export default function ExportInvoiceFilter({ canCreateInvoice }: { canCreateInvoice: boolean }) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>(getTodayRange);
  const [approvalStatus, setApprovalStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const { exporting, handleExport } = useExportInvoice();

  function resetFilters() {
    setDateRange(getTodayRange());
    setApprovalStatus("");
    setPaymentStatus("");
  }

  function handleOpenChange(nextOpen: boolean) {
    if (exporting) return;

    if (nextOpen) resetFilters();
    setOpen(nextOpen);
  }

  async function handleSubmit() {
    if (!dateRange.from || !dateRange.to || exporting) return;

    const downloaded = await handleExport({
      date_from: toLocalDateString(dateRange.from),
      date_to: toLocalDateString(dateRange.to),
      approval_status: approvalStatus || undefined,
      payment_status: paymentStatus || undefined,
    });
    if (downloaded) setOpen(false);
  }

  return (
    <FilterPopover
      open={open}
      onOpenChange={handleOpenChange}
      filterPanelClassName="w-[calc(100vw-2rem)] max-w-150"
      onReset={resetFilters}
      resetDisabled={exporting}
      side={isMobile ? "top" : "bottom"}
      trigger={
        isMobile ? (
          <PopoverTrigger
            disabled={exporting}
            render={
              <MobileFloatingActionButton
                ariaLabel="Export Invoice"
                icon={exporting ? <Loader2 className="size-5 animate-spin" /> : <FaDownload className="text-xl" />}
                colorClassName="bg-blue-600 hover:bg-blue-700"
                bottomOffset={canCreateInvoice ? "5.75rem" : "1.5rem"}
              />
            }
          />
        ) : (
          <PopoverTrigger render={<Button variant="blue" disabled={exporting} className="hidden md:inline-flex" />}>
            <FaDownload className="text-[16px]" aria-hidden="true" />
            Export
          </PopoverTrigger>
        )
      }
      actions={
        <Button
          size="sm"
          variant="blue"
          disabled={exporting || !dateRange.from || !dateRange.to}
          onClick={() => void handleSubmit()}
        >
          {exporting ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <FaDownload className="text-[16px]" aria-hidden="true" />}
          {exporting ? "Exporting..." : "Export"}
        </Button>
      }
    >
      <fieldset disabled={exporting} className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <label htmlFor="invoice-export-date" className="text-xs font-medium text-slate-500 dark:text-slate-200">
            Tanggal Kedatangan
          </label>
          <DateRangePicker
            id="invoice-export-date"
            required
            value={dateRange}
            disabled={exporting}
            onChange={(range) => setDateRange(range ?? getTodayRange())}
          />
        </div>
        <FilterSelect
          label="Status Persetujuan"
          value={approvalStatus}
          onChange={setApprovalStatus}
          placeholder="Semua"
          options={[
            { value: "draft", label: "Draft" },
            { value: "waiting_sales_spv_or_manager", label: "Menunggu Persetujuan SPV/Manager Sales" },
            { value: "waiting_finance", label: "Waiting Finance" },
            { value: "done", label: "Done" },
          ]}
        />
        <FilterSelect
          label="Status Pembayaran"
          value={paymentStatus}
          onChange={setPaymentStatus}
          placeholder="Semua"
          options={[
            { value: "unpaid", label: "Belum Dibayar" },
            { value: "partially_paid", label: "Dibayar Sebagian" },
            { value: "paid", label: "Lunas" },
          ]}
        />
      </fieldset>
    </FilterPopover>
  );
}
