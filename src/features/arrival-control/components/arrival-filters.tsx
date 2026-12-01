import FilterBar from "@/components/Filter/filter-bar";
import FilterSelect from "@/components/Filter/filter-select";

type ArrivalFiltersProps = {
  search: string;
  onSearchChange: (value: string) => void;
};

export default function ArrivalFilters({ search, onSearchChange }: ArrivalFiltersProps) {
  return (
    <FilterBar
      search={search}
      onSearchChange={onSearchChange}
      placeholder="Cari rombongan..."
      debounceDelay={250}
    >
      <div className="grid w-full grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="w-full">
          <FilterSelect
            label="Status Rombongan"
            value={""}
            onChange={() => ""}
            placeholder="Semua"
            options={[
              { value: "Belum Datang", label: "Belum Datang" },
              {
                value: "Sudah Datang",
                label: "Sudah Datang",
              },
              {
                value: "Sudah Masuk",
                label: "Sudah Masuk",
              },
              {
                value: "Sudah Pulang",
                label: "Sudah Pulang",
              },
            ]}
          />
        </div>
        <div className="w-full">
          <FilterSelect
            label="Status Penyajian IR"
            value={""}
            onChange={() => ""}
            placeholder="Semua"
            options={[
              { value: "Belum Siap", label: "Belum Siap" },
              {
                value: "Sudah Siap",
                label: "Sudah Siap",
              },
              {
                value: "Sudah Makan",
                label: "Sudah Makan",
              },
            ]}
          />
        </div>
      </div>
    </FilterBar>
  );
}
