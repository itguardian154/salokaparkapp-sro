import { useEffect, useState } from "react";
import type { AkunBankFilters, AkunBankQueryParams, AkunBankRecord } from "../types/akun-bank";
import { getMasterAkunBank } from "../service/akun-bank";

const DEFAULT_ITEM_PER_PAGE = 25;

const useMasterAkunBank = ({ enabled = true, allPages = false } = {}) => {
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dataMasterAkunBank, setDataMasterAkunBank] = useState<AkunBankRecord[]>([]);
  const [searchData, setSearchData] = useState("");
  const [filterData, setFilterData] = useState<AkunBankFilters>({
    filter: { is_active: "" },
  });

  const [itemPerPage, setItemPerPage] = useState(DEFAULT_ITEM_PER_PAGE);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageData, setPageData] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [totalData, setTotalData] = useState(0);
  const [fromPage, setFromPage] = useState<number | null>(null);
  const [toPage, setToPage] = useState<number | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const clearData = () => {
    setDataMasterAkunBank([]);
    setCurrentPage(1);
    setLastPage(1);
    setTotalData(0);
    setFromPage(null);
    setToPage(null);
  };

  useEffect(() => {
    if (!enabled) return;

    const controller = new AbortController();

    const getDataMasterAkunBank = async () => {
      setLoadingData(true);
      setError(null);

      try {
        const params: AkunBankQueryParams = {
          page: pageData,
          per_page: itemPerPage,
          ...(searchData.trim() && {
            "filter[search]": searchData.trim(),
          }),
          ...(filterData.filter.is_active && {
            "filter[is_active]":
              filterData.filter.is_active === "true"
                ? "1"
                : filterData.filter.is_active === "false"
                  ? "0"
                  : filterData.filter.is_active,
          }),
        };

        const response = await getMasterAkunBank(params, controller.signal);
        const { data, meta } = response;
        const accounts = [...data];

        if (allPages) {
          for (let page = meta.current_page + 1; page <= meta.last_page; page++) {
            const next = await getMasterAkunBank({ ...params, page }, controller.signal);
            accounts.push(...next.data);
          }
        }

        if (controller.signal.aborted) return;
        setDataMasterAkunBank(accounts);
        setCurrentPage(meta.current_page);
        setLastPage(meta.last_page);
        setTotalData(meta.total);
        setFromPage(meta.from);
        setToPage(meta.to);
      } catch (error: unknown) {
        if (controller.signal.aborted) return;

        console.error("Gagal mengambil data akun bank:", error);
        setError(
          error instanceof Error
            ? error.message
            : "Gagal mengambil data akun bank.",
        );
        clearData();
      } finally {
        if (!controller.signal.aborted) setLoadingData(false);
      }
    };

    void getDataMasterAkunBank();

    return () => controller.abort();
  }, [enabled, allPages, searchData, itemPerPage, pageData, refreshKey, filterData]);

  const handleNextPage = () => {
    if (currentPage < lastPage) {
      setPageData((previousPage) => previousPage + 1);
    }
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setPageData((previousPage) => previousPage - 1);
    }
  };

  const changeSearch = (value: string) => {
    setSearchData(value);
    setPageData(1);
  };

  const changeItemPerPage = (value: number) => {
    setItemPerPage(value);
    setPageData(1);
  };

  const changeFilters: typeof setFilterData = (nextFilters) => {
    setFilterData(nextFilters);
    setPageData(1);
  };

  const refetch = () => setRefreshKey((key) => key + 1);

  return {
    dataMasterAkunBank,
    loadingData,
    error,
    searchData,
    setSearchData: changeSearch,
    filterData,
    setFilterData: changeFilters,
    itemPerPage,
    setItemPerPage: changeItemPerPage,
    currentPage,
    lastPage,
    totalData,
    fromPage,
    toPage,
    handleNextPage,
    handlePrevPage,
    refetch,
  };
};

export default useMasterAkunBank;
