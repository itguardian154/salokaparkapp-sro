import { formatRupiah } from "@/lib/utils";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { FaBox } from "react-icons/fa6";
import type { ReportsRecord } from "../types/reports";

export default function ProductDetails({ report }: { report: ReportsRecord }) {
  const [expanded, setExpanded] = useState(false);
  const hasProduct =
    report.nama_produk != null ||
    report.kategori != null ||
    report.qty != null ||
    report.harga != null ||
    report.total_harga != null;
  const products = report.products ?? (hasProduct ? [report] : []);
  const previewCount = 2;
  const remainingCount = products.length - previewCount;
  const visibleProducts = expanded ? products : products.slice(0, previewCount);

  if (products.length === 0) return "-";

  return (
    <div className="md:w-56">
      <ol className={`grid gap-1.5 whitespace-normal ${expanded ? "max-h-60 overflow-y-auto" : ""}`}>
        {visibleProducts.map((product, index) => (
          <li
            key={index}
            className="rounded-md border border-slate-200 px-2 py-1.5 dark:border-slate-700"
          >
            <div className="flex items-start gap-1.5 text-xs">
              <FaBox
                className="mt-0.5 size-3 shrink-0 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1 font-semibold wrap-break-word">
                {product.nama_produk ?? "-"}
              </span>
              <span className="max-w-1/2 wrap-break-word rounded-md bg-sky-100 px-1.5 text-[10px] text-sky-600 dark:bg-slate-700 dark:text-slate-200">
                {product.kategori ?? "-"}
              </span>
            </div>
            <dl className="mt-1.5 flex flex-wrap gap-x-2 gap-y-1 text-[10px] leading-tight">
              <div className="grow">
                <dt className="text-slate-500 dark:text-slate-400">Qty</dt>
                <dd className="font-semibold">{product.qty ?? "-"}</dd>
              </div>
              <div className="grow">
                <dt className="text-slate-500 dark:text-slate-400">
                  Harga Satuan
                </dt>
                <dd className="whitespace-nowrap font-semibold">
                  {product.harga == null ? "-" : formatRupiah(product.harga)}
                </dd>
              </div>
              <div className="grow">
                <dt className="text-slate-500 dark:text-slate-400">Subtotal</dt>
                <dd className="whitespace-nowrap font-semibold">
                  {product.total_harga == null
                    ? "-"
                    : formatRupiah(product.total_harga)}
                </dd>
              </div>
            </dl>
          </li>
        ))}
      </ol>
      {remainingCount > 0 && (
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}
          className="group mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded text-xs font-semibold text-blue-600 focus-visible:outline-2 focus-visible:outline-offset-2 dark:text-blue-400"
        >
          {expanded ? "Sembunyikan item lainnya" : `Lihat ${remainingCount} item lainnya`}
          <ChevronDown className="size-3.5 group-aria-expanded:rotate-180" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
