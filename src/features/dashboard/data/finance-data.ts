export const financeSummary = {
  sales: 27_135_000,
  groupTransactions: 18,
  payments: 14_080_000,
  paymentCount: 9,
  outstanding: 13_055_000,
  outstandingGroups: 7,
  totalEO: 42,
  pendingEO: 7,
  approvedEO: 32,
};

export type PaymentBreakdown = {
  name: string;
  transactions: number;
  amount: number;
};

export const paymentsByBank: PaymentBreakdown[] = [
  { name: "BCA", transactions: 1, amount: 2_000_000 },
  { name: "BRI", transactions: 1, amount: 4_000_000 },
  { name: "Mandiri", transactions: 1, amount: 800_000 },
  { name: "Lainnya", transactions: 6, amount: 7_280_000 },
];

export const paymentsByType: PaymentBreakdown[] = [
  { name: "Transfer", transactions: 3, amount: 6_000_000 },
  { name: "Debit", transactions: 1, amount: 800_000 },
  { name: "Cash", transactions: 5, amount: 7_280_000 },
];

export const paymentsByPIC: PaymentBreakdown[] = [
  { name: "Sopiana", transactions: 2, amount: 6_000_000 },
  { name: "Neng Hesti", transactions: 1, amount: 800_000 },
  { name: "Tiara", transactions: 3, amount: 7_200_000 },
  { name: "Lainnya", transactions: 3, amount: 80_000 },
];

export const outstandingGroups = [
  { name: "SMP 15 Pekalongan", sales: 14_080_000, paid: 14_080_000 },
  { name: "TK ABA Nyamok", sales: 9_095_000, paid: 0 },
  { name: "SD 1 Solo", sales: 3_200_000, paid: 0 },
  { name: "Toko ABC", sales: 5_400_000, paid: 0 },
];

export const financeSegments = [
  { name: "Travel", amount: 14_080_000, color: "#22c55e" },
  { name: "Edu", amount: 9_095_000, color: "#38a3f5" },
  { name: "Corporate", amount: 3_960_000, color: "#a78bfa" },
];
