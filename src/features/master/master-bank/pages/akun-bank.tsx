import { useTable, type ColumnVisibilityState } from "@tanstack/react-table";
import { useMemo, useState } from "react";
import { getMasterAkunBankColumns } from "../columns";
import { dataTableFeatures } from "@/components/data-table/table-features";
import FilterBar from "@/components/Filter/filter-bar";
import FilterSelect from "@/components/Filter/filter-select";
import { Button } from "@/components/ui/button";
import { FaBox, FaDatabase, FaPlus } from "react-icons/fa6";
import TablePagination from "@/components/data-table/table-pagination";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import MobileDataCard from "@/components/data-table/mobile-data-card";
import MobileFloatingActionButton from "@/components/mobile-floating-action-button";
import CreateMasterAkunBank from "../components/create-bank";
import EditMasterAkunBank from "../components/edit-bank";

export default function MasterAkunBankPage() {
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});
  const [isCreateMasterOpen, setIsCreateMasterOpen] = useState(false);
  const [isEditMasterOpen, setIsEditMasterOpen] = useState(false);

  // Dummy data
  const dataMasterAkunBank = useMemo(
    () => [
      {
        id: 1,
        name: "BCA",
        account_number: "1234567890",
        is_active: true,
      },
      {
        id: 2,
        name: "BRI",
        account_number: "0987654321",
        is_active: false,
      },
    ],
    [],
  );

  const columns = useMemo(
    () =>
      getMasterAkunBankColumns(() => {
        setIsEditMasterOpen(true);
      }, true),
    [],
  );

  const table = useTable({
    features: dataTableFeatures,
    data: dataMasterAkunBank,
    columns,
    state: {
      columnVisibility,
      // pagination: { pageIndex: 0, pageSize: itemPerPage },
    },
    onColumnVisibilityChange: setColumnVisibility,
  });

  const handleCloseCreateAkunBank = () => {
    setIsCreateMasterOpen(false);
  };

    const handleCloseEditAkunBank = () => {
    setIsEditMasterOpen(false);
  };

  return (
    <>
      <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <div className="flex shrink-0 flex-col gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <FaDatabase className="text-emerald-500" aria-hidden="true" />
                <h1 className="text-lg font-bold text-slate-800 dark:text-white">
                  Master Akun Bank
                </h1>
              </div>
              <p className="ml-6 text-xs text-slate-500 dark:text-slate-400">
                Daftar akun bank saloka
              </p>
            </div>

            <div className="flex w-full items-center gap-3 lg:w-auto">
              <div className="w-full lg:w-96">
                <FilterBar
                  search={""}
                  onSearchChange={() => {}}
                  // active={Boolean(
                  //   filterData.filter.name || filterData.filter.is_active,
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
                        options={[
                          { value: "true", label: "Aktif" },
                          {
                            value: "false",
                            label: "Non Aktif",
                          },
                        ]}
                      />
                    </div>
                  </div>
                </FilterBar>
              </div>
              <div className="hidden gap-2 xl:flex">
                <Button
                  variant="primer"
                  onClick={() => setIsCreateMasterOpen(true)}
                >
                  <FaPlus className="text-[16px]" />
                  Tambah
                </Button>
              </div>
            </div>
          </div>

          <div className="border-b bg-slate-50/50 px-4 py-2 dark:border-slate-700 dark:bg-slate-900/30 sm:px-6">
            <TablePagination
              leftSlot={<ColumnVisibility table={table} />}
              itemPerPage={10}
              setItemPerPage={() => {}}
              currentPage={1}
              lastPage={1}
              fromPage={0}
              toPage={0}
              totalData={0}
              onPrev={() => {}}
              onNext={() => {}}
            />
          </div>
          {/* 
          {error ? (
            <p role="alert" className="px-4 py-3 text-sm text-red-600">
              {error}
            </p>
          ) : loadingData ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              Memuat data kategori produk...
            </p>
          ) : ( */}
          <>
            <div className="hidden min-h-0 min-w-0 flex-1 flex-col md:flex">
              <DataTable table={table} cellClassName="px-3 py-2" />
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-3 scrollbar-thin scrollbar-thumb-slate-300/60 scrollbar-track-transparent hover:scrollbar-thumb-slate-400 dark:scrollbar-thumb-slate-700 md:hidden">
              <MobileDataCard
                table={table}
                titleKey="name"
                titleLabel="Kategori Produk"
                icon={<FaBox className="h-5 w-5" aria-hidden="true" />}
                emptyTitle="Belum ada data kategori produk"
                emptyDescription="Data kategori produk akan ditampilkan di sini."
              />
            </div>
          </>
          {/* )} */}
        </div>
      </section>

      {/* FLOATING BUTTON MOBILE */}
      <MobileFloatingActionButton
        ariaLabel="Tambah Akun Bank"
        onClick={() => setIsCreateMasterOpen(true)}
      />

      {/* MOdal create akun bank */}
      <CreateMasterAkunBank
        open={isCreateMasterOpen}
        onClose={handleCloseCreateAkunBank}
      />

       <EditMasterAkunBank
        open={isEditMasterOpen}
        onClose={handleCloseEditAkunBank}
      />
    </>
  );
}
