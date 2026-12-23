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
import useMasterAkunBank from "../hooks/use-akun-bank";
import type { AkunBankRecord, CreateAkunBankPayload, UpdateAkunBankPayload } from "../types/akun-bank";
import { toast } from "@/components/ui/toast";
import useCreateAkunBank from "../hooks/use-create-akun";
import useEditAkunBank from "../hooks/use-edit-akun";
import { hasPermission } from "@/features/auth/utils/auth-storage";

export default function MasterAkunBankPage() {
  const canCreateAkunBank = hasPermission("bank-account.create");
  const canUpdateAkunBank = hasPermission("bank-account.update");
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});
  const [isCreateMasterOpen, setIsCreateMasterOpen] = useState(false);
  const [editingAkun, setEditingAkun] = useState<AkunBankRecord | null>(null);

  // Get data akun bank
  const {
    dataMasterAkunBank,
    loadingData,
    error,
    searchData,
    setSearchData,
    filterData,
    setFilterData,
    itemPerPage,
    setItemPerPage,
    currentPage,
    lastPage,
    totalData,
    fromPage,
    toPage,
    handleNextPage,
    handlePrevPage,
    refetch,
  } = useMasterAkunBank();

  // Create data akun
  const { submit: createMasterAkunBank, loading: submittingAkunBank } =
    useCreateAkunBank();
  const {
    submit: updateAkunBank,
    loading: updatingAkunBank,
    error: updateError,
    clearError: clearUpdateError,
  } = useEditAkunBank();

  // Reset Filters
  const resetFilters = () => {
    setSearchData("");
    setFilterData((current) => ({
      ...current,
      filter: {
        ...current.filter,
        is_active: "",
      },
    }));
  };

  // Handle Table dan Pagination
  const columns = useMemo(
    () =>
      getMasterAkunBankColumns((akun) => {
        if (!canUpdateAkunBank) return;
        clearUpdateError();
        setEditingAkun(akun);
      }, canUpdateAkunBank),
    [clearUpdateError, canUpdateAkunBank],
  );

  const table = useTable({
    features: dataTableFeatures,
    meta: { firstRowNumber: fromPage },
    data: dataMasterAkunBank,
    columns,
    state: {
      columnVisibility,
      pagination: { pageIndex: 0, pageSize: itemPerPage },
    },
    onColumnVisibilityChange: setColumnVisibility,
  });

  // Handle Create Bank
    const handleCreateAkunBank = async (
      payload: CreateAkunBankPayload,
    ) => {
      if (!canCreateAkunBank) return;
      try {
        await createMasterAkunBank(payload);
        setIsCreateMasterOpen(false);
        refetch();
        toast.add({
          title: "Akun bank berhasil dibuat",
          description: "Master akun bank baru sudah ditambahkan ke daftar.",
          type: "success",
          timeout: 4000,
        });
      } catch (err: unknown) {
        toast.add({
          title: "Akun bank gagal dibuat",
          description:
            err instanceof Error
              ? err.message
              : "Terjadi kesalahan saat menyimpan akun bank.",
          type: "error",
          timeout: 6000,
        });
        throw err;
      }
    };

  const handleCloseCreateAkunBank = () => {
    setIsCreateMasterOpen(false);
  };

  const handleCloseEditAkunBank = () => {
    setEditingAkun(null);
  };

  // Handle Update Akun Bank
  const handleUpdateAkunBank = async (payload: UpdateAkunBankPayload) => {
    if (!canUpdateAkunBank || !editingAkun) return;

    try {
      await updateAkunBank(editingAkun.id, payload);
      handleCloseEditAkunBank();
      refetch();
      toast.add({
        title: "Akun bank berhasil diperbarui",
        description: "Perubahan akun bank sudah tersimpan.",
        type: "success",
        timeout: 4000,
      });
    } catch (err: unknown) {
      toast.add({
        title: "Akun bank gagal diperbarui",
        description:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat memperbarui akun bank.",
        type: "error",
        timeout: 6000,
      });
      throw err;
    }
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
                  search={searchData}
                  onSearchChange={setSearchData}
                  active={Boolean(filterData.filter.is_active)}
                  onReset={resetFilters}
                >
                  <div className="grid w-full grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="w-full">
                      <FilterSelect
                        label="Status"
                      value={filterData.filter.is_active}
                        onChange={(is_active) =>
                          setFilterData((current) => ({
                            ...current,
                            filter: { ...current.filter, is_active },
                          }))
                        }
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
              {canCreateAkunBank && <div className="hidden gap-2 xl:flex">
                <Button
                  variant="primer"
                  onClick={() => setIsCreateMasterOpen(true)}
                >
                  <FaPlus className="text-[16px]" />
                  Tambah
                </Button>
              </div>}
            </div>
          </div>

          <div className="border-b bg-slate-50/50 px-4 py-2 dark:border-slate-700 dark:bg-slate-900/30 sm:px-6">
            <TablePagination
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
            />
          </div>

          {error ? (
            <p role="alert" className="px-4 py-3 text-sm text-red-600">
              {error}
            </p>
          ) : loadingData ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500">
              Memuat data kategori produk...
            </p>
          ) : (
            <>
              <div className="hidden min-h-0 min-w-0 flex-1 flex-col md:flex">
                <DataTable table={table} cellClassName="px-3 py-2" />
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-3 scrollbar-thin scrollbar-thumb-slate-300/60 scrollbar-track-transparent hover:scrollbar-thumb-slate-400 dark:scrollbar-thumb-slate-700 md:hidden">
                <MobileDataCard
                  table={table}
                  titleKey="bank_name"
                  titleLabel="Akun Bank"
                  icon={<FaBox className="h-5 w-5" aria-hidden="true" />}
                  emptyTitle="Belum ada data akun bank"
                  emptyDescription="Data akun bank akan ditampilkan di sini."
                />
              </div>
            </>
          )}
        </div>
      </section>

      {/* FLOATING BUTTON MOBILE */}
      {canCreateAkunBank && <MobileFloatingActionButton
        ariaLabel="Tambah Akun Bank"
        onClick={() => setIsCreateMasterOpen(true)}
      />}

      {/* MOdal create akun bank */}
      <CreateMasterAkunBank
        open={canCreateAkunBank && isCreateMasterOpen}
        onClose={handleCloseCreateAkunBank}
        onSubmit={handleCreateAkunBank}
        submitting={submittingAkunBank}
      />

      {canUpdateAkunBank && editingAkun && (
        <EditMasterAkunBank
          key={editingAkun.id}
          akun={editingAkun}
          submitting={updatingAkunBank}
          submitError={updateError}
          onClose={handleCloseEditAkunBank}
          onSubmit={handleUpdateAkunBank}
        />
      )}
    </>
  );
}
