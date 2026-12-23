import { useMemo, useState, useCallback, useEffect } from "react";
import { useTable } from "@tanstack/react-table";
import type {
  ColumnVisibilityState,
  PaginationState,
} from "@tanstack/react-table";
import { FaPlus, FaDatabase } from "react-icons/fa6";

import FilterBar from "@/components/Filter/filter-bar";
import FilterSearchable from "@/components/Filter/filter-searchable";
import FilterSelect from "@/components/Filter/filter-select";
import ColumnVisibility from "@/components/data-table/column-visibility";
import DataTable from "@/components/data-table/data-table";
import TablePagination from "@/components/data-table/table-pagination";
import { dataTableFeatures } from "@/components/data-table/table-features";
import MobileDataCard from "@/components/data-table/mobile-data-card";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import MobileFloatingActionButton from "@/components/mobile-floating-action-button";

import { getMasterAgentColumns } from "../columns";
import CreateMasterAgent from "../components/create-agen";
import EditMasterAgen from "../components/edit-agen";
import DetailMasterAgent from "../components/detail-agen";

import { useMasterAgent } from "../hooks/use-master-agen";
import { useCreateMasterAgent } from "../hooks/use-create-agen";

import {
  getMasterAgent,
  getMasterAgentDetail,
  updateMasterAgent,
} from "../service/master-agen-service";

import type {
  Agent,
  AgentDetail,
  CreateMasterAgentPayload,
} from "../types/master-agen";
import { hasPermission } from "@/features/auth/utils/auth-storage";

export default function MasterAgentPage() {
  const canCreateAgent = hasPermission("partner.create");
  const canEditAgent = hasPermission("partner.update");
  // Filter asosiasi
  const [associationFilter, setAssociationFilter] = useState<string | null>(
    null,
  );
  const [associationSearch, setAssociationSearch] = useState("");
  const [associationPickerOpen, setAssociationPickerOpen] = useState(false);

  // Filter kota
  const [cityFilter, setCityFilter] = useState<string | null>(null);
  const [citySearch, setCitySearch] = useState("");
  const [cityPickerOpen, setCityPickerOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<{
    cities: string[];
    associations: string[];
  }>({ cities: [], associations: [] });
  const [filterOptionsMessage, setFilterOptionsMessage] =
    useState("Memuat pilihan...");
  const [filterOptionsRefresh, setFilterOptionsRefresh] = useState(0);

  // Filter status seperti Master Produk
  const [statusFilter, setStatusFilter] = useState<string | null>(null);

  // Modal
  const [isCreateMasterOpen, setIsCreateMasterOpen] = useState(false);
  const [isDetailMasterOpen, setIsDetailMasterOpen] = useState(false);
  const [isEditMasterOpen, setIsEditMasterOpen] = useState(false);

  // Data detail dan edit
  const [selectedAgent, setSelectedAgent] = useState<AgentDetail | null>(null);
  const [selectedEditAgent, setSelectedEditAgent] =
    useState<AgentDetail | null>(null);

  const [loadingDetail, setLoadingDetail] = useState(false);
  const [loadingEdit, setLoadingEdit] = useState(false);
  const [updating, setUpdating] = useState(false);

  // Hook create agen
  const {
    submit: createAgent,
    loading: submittingAgent,
    clearError: clearCreateAgentError,
  } = useCreateMasterAgent();

  // Visibilitas kolom
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({});

  // Data agen dan filter API
  const {
    agents,
    loading,
    error,
    search,
    page,
    perPage,
    totalPages,
    totalData,
    setSearch,
    setPage,
    setPerPage,
    refetch,
  } = useMasterAgent({
    city: cityFilter ?? undefined,
    association_name: associationFilter ?? undefined,
    is_active: statusFilter ?? undefined,
  });

  const pagination: PaginationState = {
    pageIndex: page - 1,
    pageSize: perPage,
  };

  useEffect(() => {
    const controller = new AbortController();
    const loadFilterOptions = async () => {
      const cities = new Set<string>();
      const associations = new Set<string>();
      let lastPage = 1;

      setFilterOptionsMessage("Memuat pilihan...");
      try {
        for (let page = 1; page <= lastPage; page += 1) {
          const response = await getMasterAgent(
            { page, per_page: 100 },
            controller.signal,
          );
          if (controller.signal.aborted) return;

          lastPage = response.meta.last_page;
          for (const agent of response.data) {
            if (agent.city_name?.trim()) cities.add(agent.city_name);
            if (agent.association_name?.trim()) {
              associations.add(agent.association_name);
            }
          }
        }

        setFilterOptions({
          cities: [...cities],
          associations: [...associations],
        });
        setFilterOptionsMessage("Tidak ditemukan");
      } catch {
        if (!controller.signal.aborted) {
          setFilterOptionsMessage("Gagal memuat pilihan");
        }
      }
    };

    void loadFilterOptions();
    return () => controller.abort();
  }, [filterOptionsRefresh]);

  const filteredCityOptions = useMemo(
    () =>
      filterOptions.cities.filter((city) =>
        city.toLowerCase().includes(citySearch.trim().toLowerCase()),
      ),
    [filterOptions.cities, citySearch],
  );

  const filteredAssociationOptions = useMemo(
    () =>
      filterOptions.associations.filter((name) =>
        name.toLowerCase().includes(associationSearch.trim().toLowerCase()),
      ),
    [filterOptions.associations, associationSearch],
  );

  // Ambil detail agen
  const handleOpenDetail = useCallback(async (agent: Agent) => {
    setSelectedAgent(null);
    setIsDetailMasterOpen(true);
    setLoadingDetail(true);

    try {
      const response = await getMasterAgentDetail(agent.id);
      setSelectedAgent(response.data);
    } catch (err: unknown) {
      console.error("Gagal mengambil detail agen:", err);
      setIsDetailMasterOpen(false);

      toast.add({
        title: "Gagal memuat detail agen",
        description:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengambil detail agen.",
        type: "error",
        timeout: 6000,
      });
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  // Ambil data terbaru untuk modal edit
  const handleOpenEditAgent = useCallback(async (agent: Agent) => {
    if (!canEditAgent) return;

    setSelectedEditAgent(null);
    setIsEditMasterOpen(true);
    setLoadingEdit(true);

    try {
      const response = await getMasterAgentDetail(agent.id);
      setSelectedEditAgent(response.data);
    } catch (err: unknown) {
      console.error("Gagal mengambil data edit agen:", err);
      setIsEditMasterOpen(false);

      toast.add({
        title: "Gagal memuat data agen",
        description:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat mengambil data agen.",
        type: "error",
        timeout: 6000,
      });
    } finally {
      setLoadingEdit(false);
    }
  }, [canEditAgent]);

  // Kolom tabel
  const columns = useMemo(
    () =>
      getMasterAgentColumns(
        handleOpenDetail,
        canEditAgent ? handleOpenEditAgent : undefined,
      ),
    [canEditAgent, handleOpenDetail, handleOpenEditAgent],
  );

  // Submit agen baru
  const handleCreateAgent = async (
    payload: CreateMasterAgentPayload,
  ): Promise<void> => {
    if (!canCreateAgent) return;
    try {
      await createAgent(payload);

      setIsCreateMasterOpen(false);
      setPage(1);

      await refetch();
      setFilterOptionsRefresh((previous) => previous + 1);

      toast.add({
        title: "Agen berhasil dibuat",
        description: "Master agen baru sudah ditambahkan ke daftar.",
        type: "success",
        timeout: 4000,
      });
    } catch (err: unknown) {
      console.error("Gagal membuat agen:", err);

      toast.add({
        title: "Agen gagal dibuat",
        description:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat menyimpan master agen.",
        type: "error",
        timeout: 6000,
      });

      throw err;
    }
  };

  // Submit perubahan agen
  const handleUpdateAgent: React.ComponentProps<
    typeof EditMasterAgen
  >["onSubmit"] = async (id, payload) => {
    try {
      if (!canEditAgent) {
        throw new Error("Anda tidak memiliki izin untuk mengedit agen.");
      }

      setUpdating(true);

      await updateMasterAgent(id, payload);

      setIsEditMasterOpen(false);
      setSelectedEditAgent(null);

      await refetch();
      setFilterOptionsRefresh((previous) => previous + 1);

      toast.add({
        title: "Agen berhasil diperbarui",
        description: "Perubahan data agen berhasil disimpan.",
        type: "success",
        timeout: 4000,
      });
    } catch (err: unknown) {
      console.error("Gagal memperbarui agen:", err);

      toast.add({
        title: "Agen gagal diperbarui",
        description:
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat memperbarui data agen.",
        type: "error",
        timeout: 6000,
      });

      throw err;
    } finally {
      setUpdating(false);
    }
  };

  // Buka modal tambah
  const handleOpenCreateAgent = () => {
    if (!canCreateAgent) return;
    clearCreateAgentError();
    setIsCreateMasterOpen(true);
  };

  // Tutup modal tambah
  const handleCloseCreateAgent = () => {
    if (submittingAgent) return;

    setIsCreateMasterOpen(false);
    clearCreateAgentError();
  };

  // Tutup modal edit
  const handleCloseEditAgent = () => {
    if (updating || loadingEdit) return;

    setIsEditMasterOpen(false);
    setSelectedEditAgent(null);
  };

  // Pencarian seperti Master Produk
  const handleSearchChange = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  // Reset seluruh filter dan pencarian
  const resetFilters = () => {
    setAssociationFilter(null);
    setAssociationSearch("");
    setAssociationPickerOpen(false);

    setCityFilter(null);
    setCitySearch("");
    setCityPickerOpen(false);

    setStatusFilter(null);

    setSearch("");
    setPage(1);
  };

  // Status filter aktif jika salah satu filter dipilih
  const hasActiveFilters = Boolean(
    associationFilter || cityFilter || statusFilter !== null,
  );

  // Tabel
  const firstRowNumber = (page - 1) * perPage + 1;
  const table = useTable({
    features: dataTableFeatures,
    meta: { firstRowNumber },
    data: agents,
    columns,
    state: {
      columnVisibility,
      pagination,
    },
    manualPagination: true,
    pageCount: Math.max(totalPages, 1),
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: (updater) => {
      const nextPagination =
        typeof updater === "function" ? updater(pagination) : updater;

      if (nextPagination.pageSize !== pagination.pageSize) {
        setPerPage(nextPagination.pageSize);
        setPage(1);
      } else if (nextPagination.pageIndex !== pagination.pageIndex) {
        setPage(nextPagination.pageIndex + 1);
      }
    },
  });

  const rows = table.getRowModel().rows;
  const from = rows.length === 0 ? 0 : firstRowNumber;
  const to = rows.length === 0 ? 0 : from + rows.length - 1;

  return (
    <>
      <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-slate-100 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
          <div className="flex shrink-0 flex-col gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-700 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <FaDatabase className="text-emerald-500" aria-hidden="true" />
                <h1 className="text-lg font-bold text-slate-800 dark:text-white">
                  Master Agen
                </h1>
              </div>

              <p className="ml-6 text-xs text-slate-500 dark:text-slate-400">
                Kelola data agen
              </p>
            </div>

            <div className="flex w-full items-center gap-3 lg:w-auto">
              <div className="w-full lg:w-96">
                <FilterBar
                  search={search}
                  onSearchChange={handleSearchChange}
                  active={hasActiveFilters}
                  onReset={resetFilters}
                >
                  <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-2">
                    {/* FILTER KOTA */}
                    <div className="w-full">
                      <FilterSearchable<string>
                        key={cityFilter}
                        label="Kota"
                        open={cityPickerOpen}
                        onOpenChange={setCityPickerOpen}
                        search={citySearch}
                        onSearchChange={(value) => {
                          if (cityPickerOpen) setCitySearch(value);
                        }}
                        placeholder="Semua kota"
                        selectedLabel={cityFilter}
                        selectedKey={cityFilter}
                        items={filteredCityOptions}
                        emptyText={filterOptionsMessage}
                        getKey={(city) => city}
                        renderItem={(city) => city}
                        onSelect={(city) => {
                          setCityFilter(city);
                          setPage(1);
                          setCityPickerOpen(false);
                          setCitySearch("");
                        }}
                      />
                    </div>

                    {/* FILTER ASOSIASI */}
                    <div className="w-full">
                      <FilterSearchable<string>
                        key={associationFilter}
                        label="Asosiasi"
                        open={associationPickerOpen}
                        onOpenChange={setAssociationPickerOpen}
                        search={associationSearch}
                        onSearchChange={(value) => {
                          if (associationPickerOpen) setAssociationSearch(value);
                        }}
                        placeholder="Semua asosiasi"
                        selectedLabel={associationFilter}
                        selectedKey={associationFilter}
                        items={filteredAssociationOptions}
                        emptyText={filterOptionsMessage}
                        getKey={(name) => name}
                        renderItem={(name) => name}
                        onSelect={(name) => {
                          setAssociationFilter(name);
                          setPage(1);
                          setAssociationPickerOpen(false);
                          setAssociationSearch("");
                        }}
                      />
                    </div>

                    {/* FILTER STATUS */}
                    <div className="w-full">
                      <FilterSelect
                        label="Status Agen"
                        value={statusFilter ?? ""}
                        onChange={(value) => {
                          setStatusFilter(value === "" ? null : value);
                          setPage(1);
                        }}
                        placeholder="Semua"
                        options={[
                          { value: "true", label: "Aktif" },
                          { value: "false", label: "Non Aktif" },
                        ]}
                      />
                    </div>
                  </div>
                </FilterBar>
              </div>

              {/* ACTION */}
              <div className="hidden gap-2 xl:flex">
                {canCreateAgent && (
                  <Button variant="primer" onClick={handleOpenCreateAgent}>
                    <FaPlus className="text-[16px]" />
                    Tambah
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* PAGINATION DAN COLUMN VISIBILITY */}
          <div className="border-b bg-slate-50/50 px-4 py-2 dark:border-slate-700 dark:bg-slate-900/30 sm:px-6">
            <TablePagination
              leftSlot={<ColumnVisibility table={table} />}
              itemPerPage={perPage}
              setItemPerPage={(value) => {
                setPerPage(value);
                setPage(1);
              }}
              currentPage={page}
              lastPage={Math.max(totalPages, 1)}
              fromPage={from}
              toPage={to}
              totalData={totalData}
              onPrev={() => table.previousPage()}
              onNext={() => table.nextPage()}
            />
          </div>

          {/* TABLE */}
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Memuat data agen...
            </div>
          ) : error ? (
            <div className="flex flex-col items-center gap-3 p-8 text-center">
              <p className="text-sm text-red-500">{error}</p>
              <Button variant="blue" onClick={() => void refetch()}>
                Coba Lagi
              </Button>
            </div>
          ) : (
            <>
              <div className="hidden min-h-0 min-w-0 flex-1 flex-col md:flex">
                <DataTable table={table} cellClassName="px-3 py-2" />
              </div>

              <div className="min-h-0 flex-1 overflow-y-auto p-3 scrollbar-thin scrollbar-thumb-slate-300/60 scrollbar-track-transparent hover:scrollbar-thumb-slate-400 dark:scrollbar-thumb-slate-700 md:hidden">
                <MobileDataCard table={table} titleKey="name" />
              </div>
            </>
          )}
        </div>
      </section>

      {/* CREATE AGEN */}
      <CreateMasterAgent
        open={canCreateAgent && isCreateMasterOpen}
        onClose={handleCloseCreateAgent}
        onSubmit={handleCreateAgent}
        submitting={submittingAgent}
      />

      {/* FLOATING BUTTON TAMBAH AGEN - MOBILE */}
      {canCreateAgent && (
        <MobileFloatingActionButton
          ariaLabel="Tambah Agen"
          onClick={handleOpenCreateAgent}
        />
      )}

      {/* DETAIL AGEN */}
      <DetailMasterAgent
        open={isDetailMasterOpen}
        agent={selectedAgent}
        onClose={() => {
          if (loadingDetail) return;

          setIsDetailMasterOpen(false);
          setSelectedAgent(null);
        }}
      />

      {/* EDIT AGEN */}
      <EditMasterAgen
        open={canEditAgent && isEditMasterOpen}
        onClose={handleCloseEditAgent}
        agent={selectedEditAgent}
        submitting={updating || loadingEdit}
        onSubmit={handleUpdateAgent}
      />
    </>
  );
}
