import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

import { Button } from "@/components/ui/button";
import { FaFilter } from "react-icons/fa6";
import { FaSearch } from "react-icons/fa";

type FilterBarProps = {
  search: string;
  onSearchChange: (value: string) => void;
  debounceDelay?: number;
  placeholder?: string;
  active?: boolean;
  filterPanelClassName?: string;
  children?: ReactNode;
  onReset?: () => void;
};

type FilterPopoverProps = {
  trigger: ReactNode;
  children: ReactNode;
  filterPanelClassName?: string;
  onReset?: () => void;
  resetDisabled?: boolean;
  actions?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  side?: "top" | "bottom";
};

export function FilterPopover({
  trigger,
  children,
  filterPanelClassName = "lg:w-150",
  onReset,
  resetDisabled,
  actions,
  open,
  onOpenChange,
  side = "bottom",
}: FilterPopoverProps) {
  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      {trigger}
      <PopoverContent
        align="end"
        side={side}
        sideOffset={10}
        className={`${filterPanelClassName} rounded-2xl p-4 space-y-1 bg-white dark:bg-slate-700`}
      >
        {children}
        {(onReset || actions) && (
          <div className="flex justify-end gap-2 border-t pt-3">
            {onReset && (
              <Button size="sm" variant="ghost" disabled={resetDisabled} onClick={onReset}>
                Reset
              </Button>
            )}
            {actions}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

export default function FilterBar({
  search,
  onSearchChange,
  debounceDelay = 600,
  placeholder = "Cari data disini...",
  active = false,
  filterPanelClassName = "lg:w-150",
  children,
  onReset,
}: FilterBarProps) {
  const [searchValue, setSearchValue] = useState(search);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const onSearchChangeRef = useRef(onSearchChange);

  useEffect(() => {
    onSearchChangeRef.current = onSearchChange;
  }, [onSearchChange]);

  useEffect(() => {
    setSearchValue(search);
    return () => clearTimeout(searchTimeout.current);
  }, [search]);

  function changeSearch(value: string) {
    setSearchValue(value);
    clearTimeout(searchTimeout.current);
    if (value !== search) {
      searchTimeout.current = setTimeout(() => onSearchChangeRef.current(value), debounceDelay);
    }
  }

  function submitSearch() {
    clearTimeout(searchTimeout.current);
    onSearchChange(searchValue);
  }

  // Cek apakah ada isi filter
  const hasFilter = !!children;

  return (
    <div className="relative flex w-full gap-3">
      {/* Search + Filter */}
      <div className="relative flex-1">
        <input
          type="text"
          value={searchValue}
          onChange={(event) => changeSearch(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              submitSearch();
            }
          }}
          placeholder={placeholder}
          className="
            w-full
            pl-5
            pr-14
            py-2.5
            rounded-full
            border
            border-slate-200
            dark:border-slate-600
            bg-slate-50
            dark:bg-slate-700
            text-sm
            shadow-sm
            transition
            focus:outline-none
            focus:ring-2
            focus:ring-emerald-500/20
            focus:border-emerald-500
          "
        />

        {/* Filter */}
        {hasFilter ? (
          <FilterPopover
            filterPanelClassName={filterPanelClassName}
            onReset={onReset}
            trigger={
              <PopoverTrigger
                aria-label={active ? "Buka filter aktif" : "Buka filter"}
                className="
                  absolute
                  right-1
                  top-1/2
                  -translate-y-1/2
                  flex
                  h-9
                  w-9
                  items-center
                  justify-center
                  rounded-full
                  bg-primer-60
                  text-white
                  shadow-md
                  transition
                  hover:bg-primer-80
                  focus:outline-none
                  focus:ring-2
                  focus:ring-primer-80/30
                "
              >
                <FaFilter className="h-3.5 w-3.5" aria-hidden="true" />

                {active && (
                  <span
                    className="
                      absolute
                      -right-1
                      -top-1
                      h-3
                      w-3
                      rounded-full
                      border-2
                      border-white
                      bg-red-500
                    "
                  />
                )}
              </PopoverTrigger>
            }
          >
            {children}
          </FilterPopover>
        ) : (
          /* Tidak ada filter */
          <button
            type="button"
            onClick={submitSearch}
            aria-label="Cari"
            className="
                  absolute
                  right-1
                  top-1/2
                  -translate-y-1/2
                  flex
                  h-9
                  w-9
                  items-center
                  justify-center
                  rounded-full
                  bg-primer-60
                  text-white
                  shadow-md
                  transition
                  hover:bg-primer-80
                  focus:outline-none
                  focus:ring-2
                  focus:ring-primer-80/30
                "
            title="Cari"
          >
            <FaSearch className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
