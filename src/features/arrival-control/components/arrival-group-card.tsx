import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import type {
  ArrivalConfirmationAction,
  ArrivalGroup,
  FoodServingPayload,
} from "../types/arrival-control";
import { FaArrowRightToBracket, FaUsers } from "react-icons/fa6";
import { FaClock } from "react-icons/fa";
import { CheckCheck, MapPin, UserRound, UserRoundPen } from "lucide-react";

import ArrivalFoodServing from "./arrival-food-serving";

const arrivalPresentation: Partial<
  Record<
    string,
    {
      label: string;
      variant: "rose" | "orange" | "blue" | "success";
      icon: typeof FaClock;
    }
  >
> = {
  not_arrived: {
    label: "Belum Datang",
    variant: "rose",
    icon: FaClock,
  },
  arrived: {
    label: "Sudah Datang",
    variant: "orange",
    icon: FaUsers,
  },
  entered: {
    label: "Sudah Masuk",
    variant: "blue",
    icon: FaArrowRightToBracket,
  },
  departed: {
    label: "Sudah Pulang",
    variant: "success",
    icon: CheckCheck,
  },
};

type ArrivalGroupCardProps = {
  group: ArrivalGroup;
  rowNumber: number;
  confirmingArrival: boolean;
  confirmingServing: boolean;
  refreshing: boolean;
  onConfirmArrival: (
    id: number,
    action: ArrivalConfirmationAction,
  ) => Promise<void>;
  onConfirmServing: (id: number, payload: FoodServingPayload) => Promise<void>;
};

const confirmationButtons: Partial<
  Record<
    string,
    { action: ArrivalConfirmationAction; variant: "sekunder" | "blue" }
  >
> = {
  not_arrived: { action: "arrived", variant: "sekunder" },
  arrived: { action: "departed", variant: "blue" },
  entered: { action: "departed", variant: "sekunder" },
};

export default function ArrivalGroupCard({
  group,
  rowNumber,
  confirmingArrival,
  confirmingServing,
  refreshing,
  onConfirmArrival,
  onConfirmServing,
}: ArrivalGroupCardProps) {
  const canConfirmArrival = hasPermission("arrival-control.update");
  const actionsDisabled = confirmingArrival || confirmingServing || refreshing;
  const { arrivalStatus } = group;
  const statusStyle = Object.hasOwn(arrivalPresentation, arrivalStatus)
    ? arrivalPresentation[arrivalStatus]
    : undefined;
  const StatusIcon = statusStyle?.icon;
  const ticketProgress = group.totalTickets
    ? Math.min(
        100,
        Math.round((group.enteredTickets / group.totalTickets) * 100),
      )
    : 0;
  const remainingTickets = Math.max(
    0,
    group.totalTickets - group.enteredTickets,
  );
  const ticketTone =
    ticketProgress >= 80
      ? "from-emerald-400 to-emerald-600"
      : ticketProgress >= 40
        ? "from-amber-400 to-orange-500"
        : "from-rose-400 to-rose-600";
  const confirmationButton = Object.hasOwn(confirmationButtons, arrivalStatus)
    ? confirmationButtons[arrivalStatus]
    : undefined;

  return (
    <Card className="gap-0 overflow-hidden border border-slate-200 bg-white p-0 shadow-md shadow-slate-200/70 transition-shadow hover:shadow-lg hover:shadow-slate-300/60 dark:border-slate-700 dark:bg-slate-800 dark:shadow-black/20 dark:hover:shadow-black/30">
      <div className="p-4 sm:p-5">
        <header className="flex flex-col gap-4 border-b border-slate-100 pb-4 dark:border-slate-700 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 items-start gap-2.5 sm:gap-3">
            <span className="inline-flex h-7 min-w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 px-1.5 text-xs font-semibold tabular-nums text-slate-600 dark:bg-slate-700 dark:text-slate-200">
              {rowNumber}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex min-h-7 flex-wrap items-center gap-x-3 gap-y-1.5">
                <h3 className="min-w-0 break-words text-base font-semibold leading-tight text-slate-900 dark:text-white sm:text-lg">
                  {group.customerName}
                </h3>
                <Badge
                  variant="secondary"
                  className="shrink-0 gap-1 px-2 py-0.5 text-xs font-semibold"
                >
                  <FaUsers aria-hidden="true" />
                  {group.totalTickets} Pax
                </Badge>
                <Badge
                  variant={statusStyle?.variant ?? "secondary"}
                  className="shrink-0 gap-1.5 whitespace-nowrap px-2.5 py-0.5 text-xs font-semibold"
                >
                  {StatusIcon && <StatusIcon aria-hidden="true" />}
                  {statusStyle?.label ?? arrivalStatus}
                </Badge>
              </div>

              {(group.city || group.contactPerson) && (
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300 sm:text-sm">
                  {group.city && (
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <MapPin
                        size={14}
                        className="shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 break-words">{group.city}</span>
                    </span>
                  )}
                  {group.contactPerson && (
                    <span className="inline-flex min-w-0 items-center gap-1.5">
                      <UserRound
                        size={14}
                        className="shrink-0 text-slate-400"
                        aria-hidden="true"
                      />
                      <span className="min-w-0 break-words">
                        PIC {group.contactPerson}
                      </span>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
          {canConfirmArrival && confirmationButton && (
            <Button
              type="button"
              className="h-10 w-full shrink-0 gap-1.5 px-3 text-xs sm:w-auto"
              variant={
                arrivalStatus === "entered" &&
                group.cateringStatus === "Sudah Makan"
                  ? "primer"
                  : confirmationButton.variant
              }
              disabled={actionsDisabled}
              onClick={() =>
                void onConfirmArrival(group.id, confirmationButton.action)
              }
            >
              <UserRoundPen aria-hidden="true" />
              {confirmingArrival
                ? "Memproses..."
                : confirmationButton.action === "arrived"
                  ? "Konfirmasi Kedatangan"
                  : "Konfirmasi Rombongan Pulang"}
            </Button>
          )}
        </header>

        <div className="grid gap-4 border-b border-slate-100 py-4 dark:border-slate-700 md:grid-cols-2">
          <div>
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-slate-800 dark:text-white">
                  Tiket Masuk
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Progress tiket rombongan
                </p>
              </div>
              <p className="text-lg font-extrabold tabular-nums text-slate-900 dark:text-white">
                {group.enteredTickets}
                <span className="px-1 text-sm font-medium text-slate-400">
                  /
                </span>
                {group.totalTickets}
              </p>
            </div>
            <div
              className="h-2 overflow-hidden rounded-full bg-slate-100 ring-1 ring-inset ring-slate-200 dark:bg-slate-700 dark:ring-slate-600"
              role="progressbar"
              aria-label={`Tiket masuk rombongan ${group.customerName}`}
              aria-valuemin={0}
              aria-valuemax={group.totalTickets}
              aria-valuenow={group.enteredTickets}
            >
              <div
                className={`h-full rounded-full bg-gradient-to-r ${ticketTone} shadow-[0_0_10px_rgba(16,185,129,0.35)] transition-[width] duration-500`}
                style={{ width: `${ticketProgress}%` }}
              />
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span
                className={`font-bold ${ticketProgress >= 80 ? "text-emerald-700 dark:text-emerald-400" : ticketProgress >= 40 ? "text-amber-700 dark:text-amber-400" : "text-rose-700 dark:text-rose-400"}`}
              >
                {group.enteredTickets} tiket telah masuk
              </span>
              <div className="flex items-center gap-3">
                <span className="text-slate-500 dark:text-slate-400">
                  {remainingTickets} tiket belum masuk
                </span>
              </div>
            </div>
          </div>

          <ArrivalFoodServing
            group={group}
            confirmingServing={confirmingServing}
            actionsDisabled={actionsDisabled}
            onConfirmServing={onConfirmServing}
          />
        </div>
      </div>
    </Card>
  );
}
