export const salesSummary = {
  target: 3_200_000_000,
  revenue: 2_560_000_000,
  outstanding: 320_000_000,
  invoices: 12,
  pendingSO: 18,
  pendingEO: 7,
  pax: 12_640,
};

export const approvalBottlenecks = [
  { department: "Finance", pending: 5, days: 3.2 },
  { department: "Marketing", pending: 4, days: 2.1 },
  { department: "Operasional", pending: 3, days: 1.8 },
  { department: "Sales", pending: 2, days: 0.9 },
];

export type RevenueRanking = { name: string; pax:number; revenue: number };

export const topCustomers: RevenueRanking[] = [
  { name: "PT Wisata Nusantara", pax: 383_093, revenue: 560_000_000 },
  { name: "Bintel Jaya Pintor", pax: 383_093, revenue: 420_000_000 },
  { name: "Geocon", pax: 383_093, revenue: 240_000_000 },
  { name: "Kendali Media Tour", pax: 383_093, revenue: 180_000_000 },
  { name: "PCC Blitarogan", pax: 383_093, revenue: 135_000_000 },
];

export const topAreas: RevenueRanking[] = [
  { name: "KABUPATEN BANJARNEGARA", pax: 383_093, revenue: 740_000_000 },
  { name: "KABUPATEN PESISIR SELATAN", pax: 383_093, revenue: 560_000_000 },
  { name: "KABUPATEN KUANTAN SINGINGI", pax: 383_093, revenue: 420_000_000 },
  { name: "KABUPATEN TANJUNG JABUNG BARAT", pax: 383_093, revenue: 280_000_000 },
  { name: "KABUPATEN MUSI BANYUASIN", pax: 383_093, revenue: 240_000_000 },
];

export const segmentAchievements: RevenueRanking[] = [
  { name: "Travel", pax: 383_093, revenue: 1_280_000_000 },
  { name: "Corporate", pax: 383_093, revenue: 720_000_000 },
  { name: "Edu", pax: 383_093, revenue: 560_000_000 },
];

export const salesAchievements = [
  { name: "Agung Prasetyo", pax: 383_093, revenue: 460_000_000, spc: 10_000 },
  { name: "Antika Lestari", pax: 383_093, revenue: 420_000_000, spc: 10_000 },
  { name: "Monas Joan E. Siman", pax: 383_093, revenue: 380_000_000, spc: 10_000 },
  { name: "Budi Santoso", pax: 383_093, revenue: 320_000_000, spc: 10_000 },
  { name: "Arif Rahman", pax: 383_093, revenue: 260_000_000, spc: 10_000 },
];
