import type { ReactNode } from "react";
import { Ticket } from "lucide-react";
import { cn, formatRupiah } from "@/lib/utils";
import type { ShoppingVoucher } from "../../types/reservasi";

export type ShoppingVoucherView = Omit<ShoppingVoucher, "quantity" | "pecahan"> & {
    quantity: number | string;
    pecahan: number | string;
};

export function ShoppingVoucherPanel({ action, children, className }: {
    action?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section className={cn("min-w-0 overflow-hidden rounded-xl border bg-background", className)}>
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 bg-amber-50/70 px-4 py-2.5 dark:border-amber-900/50 dark:bg-amber-950/30">
                <h4 className="flex min-w-0 items-center gap-2.5 text-sm font-semibold">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                        <Ticket size={17} aria-hidden="true" />
                    </span>
                    Kupon Belanja
                </h4>
                {action}
            </header>
            {children}
        </section>
    );
}

export function ShoppingVoucherList({ vouchers }: { vouchers: ShoppingVoucherView[] | null }) {
    return (
        <ShoppingVoucherPanel className="mt-4">
            {vouchers?.length ? (
                <ul className="divide-y">
                    {vouchers.map((voucher, index) => (
                        <li key={index} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
                            <div className="min-w-0 flex-1">
                                <p className="wrap-anywhere text-sm font-semibold">{voucher.name}</p>
                                <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                                    {formatRupiah(voucher.quantity, false)} kupon
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-sm font-semibold tabular-nums text-amber-800 dark:text-amber-300">
                                    {formatRupiah(voucher.pecahan)}
                                </p>
                                <p className="mt-0.5 text-xs text-muted-foreground">per kupon</p>
                            </div>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="px-4 py-3 text-sm text-muted-foreground">Belum ada kupon belanja.</p>
            )}
        </ShoppingVoucherPanel>
    );
}
