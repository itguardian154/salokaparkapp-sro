import TablePagination from "@/components/data-table/table-pagination";
import DashboardBackground from "@/features/dashboard/components/dashboard-background";
import { useMemo, useState } from "react";
import ArrivalFilters from "../components/arrival-filters";
import ArrivalGroupCard from "../components/arrival-group-card";
import ArrivalSummary from "../components/arrival-summary";
import useArrivalControl from "../hooks/use-arrival-control";
import useArrivalConfirmation from "../hooks/use-arrival-confirmation";
import useFoodServingConfirmation from "../hooks/use-food-serving-confirmation";
import { toArrivalGroup } from "../utils/arrival-group";

export default function ArrivalCotrolPage() {
  const { data, loading, error, refetch } = useArrivalControl();
  const { confirmArrival, pendingIds: pendingArrivals } =
    useArrivalConfirmation(refetch);
  const { confirmServing, pendingIds: pendingServings } =
    useFoodServingConfirmation(refetch);
  const groups = useMemo(() => data?.details.map(toArrivalGroup) ?? [], [data]);
  const [search, setSearch] = useState("");
  const [itemPerPage, setItemPerPage] = useState(25);
  const [currentPage, setCurrentPage] = useState(1);

  const handleSearchChange = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const filteredGroups = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return groups;
    return groups.filter((group) =>
      [
        group.customerName,
        group.city,
        group.contactPerson,
        group.salesOrderNumber,
      ].some((value) => value?.toLocaleLowerCase().includes(query)),
    );
  }, [groups, search]);

  const lastPage = Math.max(1, Math.ceil(filteredGroups.length / itemPerPage));
  const page = Math.min(currentPage, lastPage);
  const pageOffset = (page - 1) * itemPerPage;
  const pageGroups = filteredGroups.slice(pageOffset, page * itemPerPage);

  return (
    <>
      <div className="-mx-4 -mt-4 shrink-0">
        <ArrivalSummary
          total={data?.summary.sales_orders_count ?? 0}
          arrived={data?.summary.ticket_summary?.not_printed ?? 0}
          notArrived={data?.summary.ticket_summary?.not_printed ?? 0}
        />
      </div>

      <section className="-mx-4 -my-4 min-h-0 min-w-0 flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300/60 scrollbar-track-transparent hover:scrollbar-thumb-slate-400 dark:scrollbar-thumb-slate-700">
        <DashboardBackground>
          <div className="hidden lg:block rounded-xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-700 dark:bg-slate-800">
            <TablePagination
              rightSlot={
                <div className="hidden w-full md:block">
                  <ArrivalFilters
                    search={search}
                    onSearchChange={handleSearchChange}
                  />
                </div>
              }
              itemPerPage={itemPerPage}
              setItemPerPage={(value) => {
                setItemPerPage(value);
                setCurrentPage(1);
              }}
              currentPage={page}
              lastPage={lastPage}
              fromPage={filteredGroups.length ? pageOffset + 1 : 0}
              toPage={Math.min(page * itemPerPage, filteredGroups.length)}
              totalData={filteredGroups.length}
              onPrev={() => setCurrentPage(Math.max(1, page - 1))}
              onNext={() => setCurrentPage(Math.min(lastPage, page + 1))}
            />
          </div>

          <div className="flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="w-full sm:max-w-md md:hidden">
              <ArrivalFilters
                search={search}
                onSearchChange={handleSearchChange}
              />
            </div>
          </div>

          <div className="space-y-4">
            {loading && !data ? (
              <p
                role="status"
                className="py-12 text-center text-sm text-slate-500"
              >
                Memuat data Arrival Control...
              </p>
            ) : error ? (
              <div className="space-y-2 py-12 text-center text-sm text-slate-500">
                <p role="alert">{error}</p>
                <button
                  type="button"
                  onClick={refetch}
                  className="font-semibold underline"
                >
                  Coba lagi
                </button>
              </div>
            ) : pageGroups.length ? (
              pageGroups.map((group, index) => (
                <ArrivalGroupCard
                  key={group.id}
                  group={group}
                  rowNumber={pageOffset + index + 1}
                  confirmingArrival={pendingArrivals.has(group.id)}
                  confirmingServing={pendingServings.has(group.id)}
                  refreshing={loading}
                  onConfirmArrival={confirmArrival}
                  onConfirmServing={confirmServing}
                />
              ))
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">
                Rombongan tidak ditemukan.
              </div>
            )}
          </div>
        </DashboardBackground>
      </section>
    </>
  );
}
