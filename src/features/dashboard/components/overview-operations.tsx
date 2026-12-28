import { Tabs } from "@base-ui/react/tabs";
import {
  ChevronDown,
  ClipboardList,
  ConciergeBell,
  Gift,
  IdCard,
  MapPin,
  ShoppingBasket,
  Ticket,
  TicketCheck,
  UserRound,
  Users,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import OverviewStatusBadge from "./overview-status-badge";
import { formatTanggal } from "@/lib/utils";
import OverviewGroupTable from "./overview-group-table";
import OverviewOperationalRow from "./overview-operational-row";
import EventEmptyState from "./event-empty-state";
import type { OverviewGroup, OverviewNeed, OverviewStatusOption, OverviewSummaryData } from "../types/dashboard-overview";

const mealStyles = {
  LB: {
    icon: ConciergeBell,
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    iconClass: "text-emerald-500",
  },
  Snack: {
    icon: ShoppingBasket,
    className:
      "bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
    iconClass: "text-orange-500",
  },
  Buffet: {
    icon: ConciergeBell,
    className:
      "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300",
    iconClass: "text-violet-500",
  },
};

type MealType = keyof typeof mealStyles;

function getMealStyle(meal: string) {
  switch (meal.toLowerCase()) {
    case "snack":
      return mealStyles.Snack;
    case "buffet":
      return mealStyles.Buffet;
    default:
      return mealStyles.LB;
  }
}

type OperationalOrder = {
  id: string;
  group: string;
  arrivalDate: string | null;
  productName: string | null;
  location: string;
  quantity: number;
  meal: string | undefined;
};

const panelClassName =
  "rounded-xl border border-slate-200/70 bg-white/90 p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900";
const headingClassName =
  "flex items-center gap-2 text-base font-semibold tracking-tight text-slate-900 dark:text-white";
const monitoringTabClass =
  "inline-flex items-center justify-center gap-2 rounded-full px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 data-active:bg-emerald-500 data-active:text-white dark:text-slate-300 dark:hover:bg-slate-800 dark:data-active:bg-emerald-600 dark:data-active:text-white";

const initialVisibleCount = 5;

function ShowMoreButton({ total, expanded, onToggle }: {
  total: number;
  expanded: boolean;
  onToggle: () => void;
}) {
  if (total <= initialVisibleCount) return null;

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-expanded={expanded}
      onClick={onToggle}
      className="mt-2 h-8 w-full gap-1.5 rounded-lg bg-emerald-50 text-xs text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300"
    >
      {expanded ? "Tampilkan Lebih Sedikit" : "Lihat Selengkapnya"}
      <ChevronDown size={14} className={expanded ? "rotate-180" : ""} aria-hidden="true" />
    </Button>
  );
}

type OperationalSummaryCardProps = {
  icon: LucideIcon;
  value: number;
  label: string;
  className: string;
  iconClass: string;
};

function OperationalSummaryCard({
  icon: Icon,
  value,
  label,
  className,
  iconClass,
}: OperationalSummaryCardProps) {
  return (
    <div
      className={`flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 ${className}`}
    >
      <Icon size={16} className={`shrink-0 ${iconClass}`} aria-hidden="true" />
      <div className="min-w-0">
        <p className="text-[10px] font-medium leading-tight">{label}</p>
        <p className="text-sm font-bold leading-tight tabular-nums">{value}</p>
      </div>
    </div>
  );
}

function GroupSummary({ summary }: { summary?: OverviewSummaryData }) {
  const metrics: { label: string; value: number; icon: LucideIcon; tone: MealType }[] = [
    { label: "Group", value: summary?.group_count ?? 0, icon: Users, tone: "LB" },
    { label: "Total Pax", value: summary?.total_pax ?? 0, icon: UserRound, tone: "Snack" },
    {
      label: "Total Tiket",
      value: summary?.total_ticket ?? 0,
      icon: Ticket,
      tone: "Buffet",
    },
    {
      label: "Komplimen",
      value: summary?.compliment ?? 0,
      icon: Gift,
      tone: "LB",
    },
    {
      label: "Voucher TL",
      value: summary?.voucher_tour_leader ?? 0,
      icon: TicketCheck,
      tone: "Snack",
    },
    {
      label: "ID Visitor",
      value: summary?.visitor_ids ?? 0,
      icon: IdCard,
      tone: "Buffet",
    },
  ];

  return (
    <div className="@container mt-2">
      <div className="grid grid-cols-3 gap-1.5 @lg:grid-cols-6">
        {metrics.map(({ label, value, icon, tone }) => (
          <OperationalSummaryCard
            key={label}
            label={label}
            value={value}
            icon={icon}
            className={mealStyles[tone].className}
            iconClass={mealStyles[tone].iconClass}
          />
        ))}
      </div>
    </div>
  );
}

function MealBadge({ meal }: { meal: string }) {
  const { icon: Icon, className, iconClass } = getMealStyle(meal);
  return (
    <span
      className={`inline-flex min-w-20 items-center justify-center gap-2 rounded-full px-2.5 py-1.5 text-xs font-semibold ${className}`}
    >
      <Icon size={17} className={iconClass} aria-hidden="true" />
      {meal}
    </span>
  );
}

function MonitoringList({ orders }: { orders: OperationalOrder[] }) {
  if (orders.length === 0) {
    return (
      <p className="px-3 py-10 text-center text-sm text-slate-500">
        Tidak ada jadwal makanan pada tanggal ini.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-slate-100 dark:divide-slate-800">
      {orders.map((order, index) => (
        <OverviewOperationalRow
          key={order.id}
          index={index}
          group={order.group}
          detail={
            <>
              <MapPin
                size={14}
                className="shrink-0 text-emerald-500"
                aria-hidden="true"
              />
              <span>Kedatangan {formatTanggal(order.arrivalDate)}</span>
              <span aria-hidden="true">•</span> {order.productName || "—"}
              <span aria-hidden="true">•</span> Lokasi {order.location || "—"}
              <span aria-hidden="true">•</span> {order.quantity} Pcs
            </>
          }
          trailing={order.meal && (
            <div className="hidden sm:block">
              <MealBadge meal={order.meal} />
            </div>
          )}
        />
      ))}
    </ul>
  );
}

export default function OverviewOperations({ summary, groups, needs, statusOptions }: {
  summary?: OverviewSummaryData;
  groups: OverviewGroup[];
  needs: OverviewNeed[];
  statusOptions: OverviewStatusOption[];
}) {
  const [activeTab, setActiveTab] = useState("groups");
  const [mealsExpanded, setMealsExpanded] = useState(false);
  const [groupsExpanded, setGroupsExpanded] = useState(false);
  const [needsExpanded, setNeedsExpanded] = useState(false);
  const isMealsTab = activeTab === "meals";
  const HeadingIcon = isMealsTab ? Utensils : Users;
  const orders: OperationalOrder[] = needs.flatMap((need) =>
    need.serving_locations.map((serving, index) => ({
      id: `${need.event_order_id}-${index}`,
      group: need.group_name,
      arrivalDate: need.arrival_date,
      productName: need.product_name,
      location: serving.location.trim(),
      quantity: serving.quantity,
      meal: serving.serving_type?.trim() || undefined,
    })),
  );
  const mealTotals = new Map<string, { label: string; quantity: number }>();
  for (const order of orders) {
    if (!order.meal) continue;
    const key = order.meal.toLowerCase();
    const total = mealTotals.get(key);
    mealTotals.set(key, {
      label: total?.label ?? order.meal,
      quantity: (total?.quantity ?? 0) + order.quantity,
    });
  }
  const visibleOrders = mealsExpanded ? orders : orders.slice(0, initialVisibleCount);
  const visibleGroups = groupsExpanded ? groups : groups.slice(0, initialVisibleCount);
  const visibleNeeds = needsExpanded ? needs : needs.slice(0, initialVisibleCount);
  const statusLabels = new Map(statusOptions.map(({ value, label }) => [value, label]));

  return (
    <section className="grid items-stretch gap-3 lg:grid-cols-[1.34fr_1fr]">
      <article className={panelClassName}>
        <Tabs.Root
          value={activeTab}
          onValueChange={setActiveTab}
          className="flex h-full flex-col"
        >
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
            <h2 className={headingClassName}>
              <HeadingIcon
                size={22}
                className="text-emerald-500"
                aria-hidden="true"
              />
              {isMealsTab ? "Daftar Makanan" : "Daftar Rombongan"}
            </h2>
            <Tabs.List
              aria-label="Monitoring operasional"
              className="flex gap-1 rounded-full border border-slate-200 bg-slate-50 p-0.5 shadow-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <Tabs.Tab value="groups" className={monitoringTabClass}>
                <Users size={17} aria-hidden="true" /> Rombongan
              </Tabs.Tab>
              <Tabs.Tab value="meals" className={monitoringTabClass}>
                <Utensils size={15} aria-hidden="true" /> Makanan
              </Tabs.Tab>
            </Tabs.List>
          </div>

          <Tabs.Panel value="meals" className="flex-1">
            <div className="mt-2 grid grid-cols-3 gap-1.5">
              {Array.from(mealTotals, ([key, { label, quantity }]) => (
                <OperationalSummaryCard
                  key={key}
                  value={quantity}
                  label={`${label} (Pcs)`}
                  {...getMealStyle(label)}
                />
              ))}
            </div>
            <MonitoringList orders={visibleOrders} />
            <ShowMoreButton
              total={orders.length}
              expanded={mealsExpanded}
              onToggle={() => setMealsExpanded((expanded) => !expanded)}
            />
          </Tabs.Panel>
          <Tabs.Panel value="groups" className="flex-1">
            <GroupSummary summary={summary} />
            <OverviewGroupTable orders={visibleGroups} />
            <ShowMoreButton
              total={groups.length}
              expanded={groupsExpanded}
              onToggle={() => setGroupsExpanded((expanded) => !expanded)}
            />
          </Tabs.Panel>
        </Tabs.Root>
      </article>

      <div className="grid gap-3">
        <article className={`${panelClassName} flex flex-col`}>
          <div className="flex items-start gap-3">
            <ClipboardList
              size={27}
              className="shrink-0 text-emerald-500"
              aria-hidden="true"
            />
            <div>
              <h2 className="text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                Kebutuhan EO Hari Ini
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Informasi kebutuhan operasional hari ini
              </p>
            </div>
          </div>

          {visibleNeeds.length > 0 ? (
            <>
              <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800">
                {visibleNeeds.map((need, index) => (
                  <OverviewOperationalRow
                    key={need.event_order_id}
                    index={index}
                    group={need.group_name}
                    detail={`${need.department_name} · ${need.product_name || "—"} · ${need.quantity} Pcs`}
                    trailing={(
                      <OverviewStatusBadge
                        status={need.status}
                        label={statusLabels.get(need.status) ?? need.status_label}
                      />
                    )}
                  />
                ))}
              </ul>
              <ShowMoreButton
                total={needs.length}
                expanded={needsExpanded}
                onToggle={() => setNeedsExpanded((expanded) => !expanded)}
              />
            </>
          ) : (
            <EventEmptyState />
          )}
        </article>
      </div>

    </section>
  );
}
