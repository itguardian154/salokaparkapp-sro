import { Tabs } from "@base-ui/react/tabs";
import {
  Check,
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
import AppModal from "@/components/base-modal";
import { Button } from "@/components/ui/button";
import OverviewGroupTable from "./overview-group-table";
import OverviewOperationalRow from "./overview-operational-row";
import {
  groupOrders,
  operationalOrders,
  overviewSummary,
  type GroupOrder,
  type MealType,
  type OperationalOrder,
} from "../data/overview-data";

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

function GroupSummary({ orders }: { orders: GroupOrder[] }) {
  const totals = orders.reduce(
    (total, order) => ({
      pax: total.pax + order.pax,
      tickets: total.tickets + order.tickets,
      compliments: total.compliments + order.compliments,
      tourLeaderVouchers: total.tourLeaderVouchers + order.tourLeaderVouchers,
      visitorIds: total.visitorIds + order.visitorIds,
    }),
    { pax: 0, tickets: 0, compliments: 0, tourLeaderVouchers: 0, visitorIds: 0 },
  );
  const metrics: { label: string; value: number; icon: LucideIcon; tone: MealType }[] = [
    { label: "Group", value: orders.length, icon: Users, tone: "LB" },
    { label: "Total Pax", value: totals.pax, icon: UserRound, tone: "Snack" },
    {
      label: "Total Tiket",
      value: totals.tickets,
      icon: Ticket,
      tone: "Buffet",
    },
    {
      label: "Komplimen",
      value: totals.compliments,
      icon: Gift,
      tone: "LB",
    },
    {
      label: "Voucher TL",
      value: totals.tourLeaderVouchers,
      icon: TicketCheck,
      tone: "Snack",
    },
    {
      label: "ID Visitor",
      value: totals.visitorIds,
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

function MealBadge({ meal }: { meal: MealType }) {
  const { icon: Icon, className, iconClass } = mealStyles[meal];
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
              {order.location} <span aria-hidden="true">•</span> {order.pax} Pax
              <span aria-hidden="true">•</span> {order.quantity} Pcs
            </>
          }
          trailing={
            <div className="hidden sm:block">
              <MealBadge meal={order.meal} />
            </div>
          }
        />
      ))}
    </ul>
  );
}

export default function OverviewOperations({ hasData }: { hasData: boolean }) {
  const [activeTab, setActiveTab] = useState("groups");
  const [mealsExpanded, setMealsExpanded] = useState(false);
  const [groupsExpanded, setGroupsExpanded] = useState(false);
  const isMealsTab = activeTab === "meals";
  const HeadingIcon = isMealsTab ? Utensils : Users;
  const [selected, setSelected] = useState<OperationalOrder | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const orders = hasData ? operationalOrders : [];
  const groups = hasData ? groupOrders : [];
  const visibleOrders = mealsExpanded ? orders : orders.slice(0, initialVisibleCount);
  const visibleGroups = groupsExpanded ? groups : groups.slice(0, initialVisibleCount);
  const upcoming = hasData ? overviewSummary.upcoming : 0;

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
              {(Object.keys(mealStyles) as MealType[]).map((meal) => {
                return (
                  <OperationalSummaryCard
                    key={meal}
                    value={hasData ? overviewSummary.meals[meal] : 0}
                    label={`${meal} (Pcs)`}
                    {...mealStyles[meal]}
                  />
                );
              })}
            </div>
            <MonitoringList orders={visibleOrders} />
            <ShowMoreButton
              total={orders.length}
              expanded={mealsExpanded}
              onToggle={() => setMealsExpanded((expanded) => !expanded)}
            />
          </Tabs.Panel>
          <Tabs.Panel value="groups" className="flex-1">
            <GroupSummary orders={groups} />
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
        <article className={panelClassName}>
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

          <p className="mt-2 flex items-center gap-2 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
            <Check
              size={16}
              className="shrink-0 rounded-full bg-emerald-500 p-0.5 text-white"
              aria-hidden="true"
            />
            {hasData
              ? "Kebutuhan sesuai dengan jadwal event hari ini"
              : "Tidak ada kebutuhan pada tanggal yang dipilih"}
          </p>
        </article>
      </div>

      <AppModal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected?.group ?? "Detail Operasional"}
      >
        {selected && (
          <dl className="grid grid-cols-2 gap-4 p-5 text-sm">
            <dt>Lokasi</dt>
            <dd className="font-medium">{selected.location}</dd>
            <dt>Jumlah rombongan</dt>
            <dd>{selected.pax} Pax</dd>
            <dt>Jenis makanan</dt>
            <dd>
              <MealBadge meal={selected.meal} />
            </dd>
            <dt>Jumlah makanan</dt>
            <dd>{selected.quantity} Pcs</dd>
          </dl>
        )}
      </AppModal>
      <AppModal
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        title="Info Penting"
      >
        <div className="space-y-2 p-5 text-sm">
          <p className="font-semibold">
            {upcoming} Event Order akan datang dalam 2 jam lagi.
          </p>
          {orders.slice(0, upcoming).map((order) => (
            <p key={order.id}>
              {order.group} · {order.pax} Pax
            </p>
          ))}
        </div>
      </AppModal>
    </section>
  );
}
