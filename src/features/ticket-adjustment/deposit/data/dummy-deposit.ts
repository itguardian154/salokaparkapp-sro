import type { DepositRow } from "../types/deposit";

const groups = [
  "Grup MBG",
  "Grup GENK Solo",
  "Grup KDMP",
  "Grup Dahlia",
  "Grup Edelweis",
];
const sales = ["Jokowi", "Prabowo", "Ganjar"];
const statuses = ["menunggu_persetujuan", "disetujui", "ditolak"];

export const dummyDeposits: DepositRow[] = Array.from(
  { length: 30 },
  (_, index) => ({
    id: index + 1,
    referenceNumber: `DEP-DEMO-${String(index + 1).padStart(3, "0")}`,
    salesPerson: sales[index % sales.length],
    groupName: groups[index % groups.length],
    arrivalDate: `2026-12-${String(1 + (index % 15)).padStart(2, "0")}`,
    type: "group",
    amount: (index % 4) * 50_000,
    status: statuses[Math.floor(index / 2) % statuses.length],
  }),
);
