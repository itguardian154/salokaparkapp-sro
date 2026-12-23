import dayjs from "dayjs";
import { FaUtensils } from "react-icons/fa6";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { hasPermission } from "@/features/auth/utils/auth-storage";
import type { ArrivalGroup, FoodServingPayload } from "../types/arrival-control";

const cateringPresentation = new Map<
  string,
  { variant: "rose" | "blue" | "success"; nextStatus?: FoodServingPayload["status"] }
>([
  ["Belum Siap", { variant: "rose", nextStatus: "Siap" }],
  ["Siap", { variant: "blue", nextStatus: "Sudah Makan" }],
  ["Sudah Siap", { variant: "blue", nextStatus: "Sudah Makan" }],
  ["Sudah Makan", { variant: "success" }],
]);

type ArrivalFoodServingProps = {
  group: ArrivalGroup;
  confirmingServing: boolean;
  actionsDisabled: boolean;
  onConfirmServing: (id: number, payload: FoodServingPayload) => Promise<void>;
};

export default function ArrivalFoodServing({
  group,
  confirmingServing,
  actionsDisabled,
  onConfirmServing,
}: ArrivalFoodServingProps) {
  const canConfirmServing = hasPermission("arrival-control.update");
  const cateringStyle = cateringPresentation.get(group.cateringStatus ?? "");
  const nextServingStatus = cateringStyle?.nextStatus;

  return (
    <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex min-w-0 items-center gap-3 rounded-xl p-2.5 sm:flex-1">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
          <FaUtensils className="h-4 w-4" aria-hidden="true" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Status Penyajian IR
          </p>
          <Badge
            variant={cateringStyle?.variant ?? "secondary"}
            className="mt-0.5 px-2 py-0.5 text-xs font-bold"
          >
            {group.cateringStatus ?? "Tanpa penyajian"}
          </Badge>
        </div>
      </div>
      {canConfirmServing && nextServingStatus && (
        <Button
          type="button"
          variant={nextServingStatus === "Siap" ? "blue" : "primer"}
          className="h-9 w-full shrink-0 gap-1.5 px-3 text-xs sm:w-auto"
          disabled={actionsDisabled}
          onClick={() => {
            const clickedAt = dayjs().format("HH:mm");
            void onConfirmServing(
              group.id,
              nextServingStatus === "Siap"
                ? { status: "Siap", ready_at: clickedAt }
                : { status: "Sudah Makan", meal_at: clickedAt },
            );
          }}
        >
          <FaUtensils aria-hidden="true" />
          {confirmingServing ? "Memproses..." : `Konfirmasi ${nextServingStatus}`}
        </Button>
      )}
    </div>
  );
}
