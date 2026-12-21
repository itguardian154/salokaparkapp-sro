import eoEmptyIllustration from "../assets/eo-empty.png";

export default function EventEmptyState() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-2 px-3 py-6 text-center">
      <img src={eoEmptyIllustration} alt="" width={240} className="h-auto max-w-full object-contain" />
      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Belum ada data</p>
    </div>
  );
}
