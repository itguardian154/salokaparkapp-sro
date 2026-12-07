import type { RescheduleRow } from "../types/reschedule";

const groups = [
  "Grup Anggrek",
  "Grup Beringin",
  "Grup Cemara",
  "Grup Dahlia",
  "Grup Edelweis",
];
const sales = ["Ayu Pratama", "Bima Nugraha", "Citra Lestari"];
const statuses = ["menunggu_persetujuan", "disetujui", "ditolak"];

export const dummyReschedules: RescheduleRow[] = Array.from(
  { length: 30 },
  (_, index) => ({
    id: index + 1,
    referenceNumber: `RSC-DEMO-${String(index + 1).padStart(3, "0")}`,
    salesPerson: sales[index % sales.length],
    groupName: groups[index % groups.length],
    arrivalDate: `2026-12-${String(1 + (index % 15)).padStart(2, "0")}`,
    type: "group",
    amount: (index % 4) * 50_000,
    status: statuses[Math.floor(index / 2) % statuses.length],
  }),
);
