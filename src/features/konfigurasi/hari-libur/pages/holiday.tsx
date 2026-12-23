import { dataTableFeatures } from "@/components/data-table/table-features";
import FilterBar from "@/components/Filter/filter-bar";
import FilterSelect from "@/components/Filter/filter-select";
import { Button } from "@/components/ui/button";
import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { FaBox, FaCalendarDay, FaPlus } from "react-icons/fa6";
import { useMemo, useState } from "react";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";
import type { HolidayRecord } from "../types/holiday";
import { getHolidayColumns } from "../columns";
import CreateHoliday from "../components/create-holiday";
import MobileFloatingActionButton from "@/components/mobile-floating-action-button";
import FilterDate, { type FilterDateValue } from "@/components/Filter/filter-date";
import EditHoliday from "../components/edit-holiday";
import { hasPermission } from "@/features/auth/utils/auth-storage";

export default function HolidayPage() {
  const canCreateHoliday = hasPermission("holiday.create");
  const canUpdateHoliday = hasPermission("holiday.update");
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});

  const [isCreateHolidayOpen, setIsCreateHolidayOpen] = useState(false);
  const [isEditHolidayOpen, setIsEditHolidayOpen] = useState(false);
  const [filterDate, setFilterDate] = useState<FilterDateValue>({
    startDate: null,
    endDate: null,
  });

  const dataHoliday = useMemo<HolidayRecord[]>(
    () => [
      {
        id: 1,
        holiday_name: "	PEAK SEASON NATARU 2026",
        date_start: "1-1-2026",
        date_end: "1-1-2026",
        status: "Aktif",
      },
    ],
    [],
  );

  const columns = useMemo(
    () => getHolidayColumns(setIsEditHolidayOpen, canUpdateHoliday),
    [setIsEditHolidayOpen, canUpdateHoliday],
  );

  const table = useTable({
    features: dataTableFeatures,
    data: dataHoliday,
    columns,
    state: {
      columnVisibility,
      // pagination: { pageIndex: 0, pageSize: itemPerPage },
    },
    onColumnVisibilityChange: setColumnVisibility,
  });

  const handleCloseCreateHoliday = () => {
    setIsCreateHolidayOpen(false);
  };

  const handleCloseEditHoliday = () => {
    setIsEditHolidayOpen(false);
  };

  return (
    <>
      <section className="min-w-0 space-y-5">
        <div className="overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <FaCalendarDay
                  className="text-emerald-500"
                  aria-hidden="true"
                />
                <h1 className="text-lg font-bold text-slate-800 dark:text-white">
                  Hari Libur
                </h1>
              </div>
              <p className="ml-6 text-xs text-slate-500 dark:text-slate-400">
                Daftar hari libur
              </p>
            </div>

            <div className="flex w-full items-center gap-3 lg:w-auto">
              <div className="w-full lg:w-96">
                <FilterBar
                  search={""}
                  onSearchChange={() => {}}
                  // active={Boolean(
                  //   filterData.filter.department_id ||
                  //   filterData.filter.status ||
                  //   filterData.filter.is_active,
                  // )}
                  // onReset={resetFilters}
                >
                  <div className="grid w-full grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="w-full">
                      <FilterSelect
                        label="Status"
                        value={""}
                        onChange={() => {}}
                        placeholder="Semua"
                        options={[{ value: "draft", label: "Draft" }]}
                      />
                    </div>
                    <FilterDate
                      label="Tanggal"
                      useRange
                      value={filterDate}
                      onChange={(value) => setFilterDate(value)}
                    />
                  </div>
                </FilterBar>
              </div>
              {canCreateHoliday && <div className="hidden gap-2 xl:flex">
                <Button
                  variant="primer"
                  onClick={() => setIsCreateHolidayOpen(true)}
                >
                  <FaPlus className="text-[16px]" />
                  Tambah
                </Button>
              </div>}
            </div>
          </div>

          <div className="border-b bg-slate-50/50 px-4 py-2 dark:border-slate-700 dark:bg-slate-900/30 sm:px-6">
            {/* <TablePagination
              leftSlot={<ColumnVisibility table={table} />}
              itemPerPage={itemPerPage}
              setItemPerPage={setItemPerPage}
              currentPage={currentPage}
              lastPage={lastPage}
              fromPage={fromPage ?? 0}
              toPage={toPage ?? 0}
              totalData={totalData}
              onPrev={handlePrevPage}
              onNext={handleNextPage}
            /> */}
          </div>

          {/* {error ? (
            <p role="alert" className="px-4 py-3 text-sm text-red-600">
              {error}
            </p>
          ) : loadingData ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              Memuat data produk...
            </p>
          ) : ( */}
          <>
            <div className="hidden md:block">
              <DataTable table={table} cellClassName="px-3 py-2" />
            </div>
            <div className="p-3 md:hidden">
              <MobileDataCard
                table={table}
                titleKey="id"
                titleLabel="Hari Libur"
                icon={<FaBox className="h-5 w-5" aria-hidden="true" />}
                emptyTitle="Belum ada data hari libur"
                emptyDescription="Data hari libur akan ditampilkan di sini."
              />
            </div>
          </>
        </div>
      </section>

      {canCreateHoliday && <MobileFloatingActionButton
        ariaLabel="Tambah Hari Libur"
        onClick={() => setIsCreateHolidayOpen(true)}
      />}

      <CreateHoliday
        open={canCreateHoliday && isCreateHolidayOpen}
        onClose={handleCloseCreateHoliday}
      />

      <EditHoliday open={canUpdateHoliday && isEditHolidayOpen} onClose={handleCloseEditHoliday} />
    </>
  );
}
