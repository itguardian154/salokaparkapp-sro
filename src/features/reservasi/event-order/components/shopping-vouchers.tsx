import type { ReactNode } from "react";
import { Ticket, Utensils } from "lucide-react";
import { cn, formatRupiah } from "@/lib/utils";
import type {
    MealVoucherValue,
    ShoppingVoucher,
} from "../../types/reservasi";

export type ShoppingVoucherView = Omit<
    ShoppingVoucher,
    "quantity" | "pecahan"
> & {
    quantity: number | string;
    pecahan: number | string;
};

const voucherVariants = {
    amber: {
        header: "border-amber-100 bg-amber-50/70 dark:border-amber-900/50 dark:bg-amber-950/30",
        icon: "bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200",
        component: Ticket,
    },
    emerald: {
        header: "border-emerald-100 bg-emerald-50/70 dark:border-emerald-900/50 dark:bg-emerald-950/30",
        icon: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200",
        component: Utensils,
    },
    blue: {
        header: "border-blue-200 bg-blue-100/80 text-blue-900 dark:border-blue-800/60 dark:bg-blue-900/40 dark:text-blue-100",
        icon: "bg-blue-200 text-blue-800 dark:bg-blue-900/60 dark:text-blue-200",
        component: Ticket,
    },
    yellow: {
        header: "border-yellow-200 bg-yellow-100/80 text-yellow-900 dark:border-yellow-800/60 dark:bg-yellow-900/40 dark:text-yellow-100",
        icon: "bg-yellow-200 text-yellow-800 dark:bg-yellow-900/60 dark:text-yellow-200",
        component: Utensils,
    },
};

type VoucherPanelProps = {
    title: string;
    action?: ReactNode;
    children: ReactNode;
    className?: string;
    variant?: keyof typeof voucherVariants;
};

export function VoucherPanel({
    title,
    action,
    children,
    className,
    variant = "amber",
}: VoucherPanelProps) {
    const theme = voucherVariants[variant];
    const Icon = theme.component;

    return (
        <section
            className={cn(
                "min-w-0 overflow-hidden rounded-xl border bg-background",
                className
            )}
        >
            <header
                className={cn(
                    "flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5",
                    theme.header
                )}
            >
                <h4 className="flex min-w-0 items-center gap-2.5 text-sm font-semibold">
                    <span
                        className={cn(
                            "grid size-8 shrink-0 place-items-center rounded-lg",
                            theme.icon
                        )}
                    >
                        <Icon size={17} aria-hidden="true" />
                    </span>

                    {title}
                </h4>

                {action}
            </header>

            {children}
        </section>
    );
}

export function ShoppingVoucherList({
    vouchers,
}: {
    vouchers: ShoppingVoucherView[] | null;
}) {
    return (
        <VoucherPanel
            title="Kupon Belanja"
            variant="blue"
            className="border-blue-200 bg-blue-50/60 dark:border-blue-800/60 dark:bg-blue-950/20"
        >
            {vouchers?.length ? (
                <ul className="divide-y">
                    {vouchers.map((voucher, index) => (
                        <li
                            key={index}
                            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3"
                        >
                            <div className="min-w-0 flex-1">
                                <p className="wrap-anywhere text-sm font-semibold">
                                    {voucher.name}
                                </p>

                                <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                                    {formatRupiah(voucher.quantity, false)} kupon
                                </p>
                            </div>

                            <div className="text-right">
                                <p className="text-sm font-semibold tabular-nums text-blue-800 dark:text-blue-300">
                                    {formatRupiah(voucher.pecahan)}
                                </p>

                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    per kupon
                                </p>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="px-4 py-3 text-sm text-muted-foreground">
                    Belum ada kupon belanja.
                </p>
            )}
        </VoucherPanel>
    );
}

export function MealVoucherList({
    vouchers,
}: {
    vouchers: MealVoucherValue;
}) {
    const totalQuantity = Array.isArray(vouchers)
        ? vouchers.reduce(
            (sum, voucher) => sum + (Number(voucher.quantity) || 0),
            0
        )
        : vouchers;

    return (
        <VoucherPanel
            title="Kupon Makan"
            variant="yellow"
            className="border-yellow-200 bg-yellow-50/60 dark:border-yellow-800/60 dark:bg-yellow-950/20"
        >
            {Array.isArray(vouchers) && vouchers.length > 0 ? (
                <ul className="divide-y">
                    {vouchers.map((voucher, index) => (
                        <li
                            key={index}
                            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3"
                        >
                            <p className="min-w-0 flex-1 wrap-anywhere text-sm font-semibold">
                                {voucher.name}
                            </p>

                            <p className="text-sm font-semibold tabular-nums text-yellow-800 dark:text-yellow-300">
                                {voucher.quantity == null ||
                                    voucher.quantity === ""
                                    ? "-"
                                    : `${formatRupiah(voucher.quantity, false)} kupon`}
                            </p>
                        </li>
                    ))}
                </ul>
            ) : null}

            <div className="flex items-center justify-between gap-2 border-t px-4 py-3 text-sm font-semibold">
                <span>Total Kupon Makan</span>

                <span className="tabular-nums">
                    {totalQuantity == null
                        ? "-"
                        : `${formatRupiah(totalQuantity, false)} kupon`}
                </span>
            </div>
        </VoucherPanel>
    );
}
