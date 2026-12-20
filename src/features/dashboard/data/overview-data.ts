import dayjs from "dayjs";

export type EventOrderStatus = "Approved" | "Pending" | "Process" | "Draft";
export type MealType = "LB" | "Snack" | "Buffet";

export type EventOrder = {
  id: number;
  number: string;
  eventDate: string;
  group: string;
  arrivalDate: string;
  pax: number;
  gate: string;
  status: EventOrderStatus;
};

export type OperationalOrder = {
  id: number;
  group: string;
  location: string;
  pax: number;
  quantity: number;
  meal: MealType;
};

export type GroupOrder = {
  id: number;
  group: string;
  arrivalTime: string;
  pax: number;
  tickets: number;
  compliments: number;
  tourLeaderVouchers: number;
  visitorIds: number;
};

export const overviewDate = dayjs().format("YYYY-MM-DD");

export const overviewSummary = {
  total: 42,
  pending: 7,
  approved: 32,
  changes: { total: 2, pending: 1, approved: 0 },
  meals: { LB: 110, Snack: 20, Buffet: 357 },
  upcoming: 3,
  upcomingTime: "10:00 WIB",
};

export const groupOrders: GroupOrder[] = [
  { id: 1, group: "MIT AL FALAH JEPARA", arrivalTime: "10:00 WIB", pax: 196, tickets: 196, compliments: 4, tourLeaderVouchers: 2, visitorIds: 196 },
  { id: 2, group: "SD 1 Solo", arrivalTime: "11:00 WIB", pax: 200, tickets: 200, compliments: 4, tourLeaderVouchers: 2, visitorIds: 200 },
  { id: 3, group: "TK ABA Nyamok", arrivalTime: "13:00 WIB", pax: 190, tickets: 190, compliments: 4, tourLeaderVouchers: 2, visitorIds: 190 },
  { id: 4, group: "SMK 15 Pekalongan", arrivalTime: "09:00 WIB", pax: 300, tickets: 300, compliments: 4, tourLeaderVouchers: 2, visitorIds: 300 },
  { id: 5, group: "Kandil Jaya Timur", arrivalTime: "09:00 WIB", pax: 150, tickets: 150, compliments: 4, tourLeaderVouchers: 2, visitorIds: 150 },
  { id: 6, group: "MKKS SMA Negeri Kab. Cirebon", arrivalTime: "12:00 WIB", pax: 50, tickets: 50, compliments: 2, tourLeaderVouchers: 1, visitorIds: 50 },
];

export const operationalOrders: OperationalOrder[] = [
  { id: 1, group: "MA Binaul Ummah Bantul Yogyakarta", location: "LB Downtown A", pax: 57, quantity: 59, meal: "LB" },
  { id: 2, group: "SDN 1 Sambirejo Grobogan", location: "LB Plaza", pax: 42, quantity: 31, meal: "LB" },
  { id: 3, group: "DG (Dewan Gosling) Semarang", location: "LB Downtown A", pax: 17, quantity: 20, meal: "Snack" },
  { id: 4, group: "MKKS SMA Negeri Kab. Cirebon", location: "Buffet Pesisir B", pax: 50, quantity: 50, meal: "Buffet" },
  { id: 5, group: "MT Al Falah Jepara", location: "LB Plaza", pax: 20, quantity: 20, meal: "LB" },
  { id: 6, group: "SMK 15 Pekalongan", location: "Buffet Pesisir A", pax: 100, quantity: 100, meal: "Buffet" },
];

export const recentEventOrders: EventOrder[] = [
  { id: 1, number: "EO031111624", eventDate: overviewDate, group: "MT AL FALAH JEPARA", arrivalDate: overviewDate, pax: 198, gate: "10.00 WIB", status: "Approved" },
  { id: 2, number: "EO031111625", eventDate: overviewDate, group: "SMK 15 Pekalongan", arrivalDate: overviewDate, pax: 300, gate: "09.00 WIB", status: "Pending" },
  { id: 3, number: "EO031111626", eventDate: overviewDate, group: "SD 1 Solo", arrivalDate: overviewDate, pax: 200, gate: "11.00 WIB", status: "Approved" },
  { id: 4, number: "EO031111627", eventDate: overviewDate, group: "TK ABA Ngrumbok", arrivalDate: overviewDate, pax: 100, gate: "13.00 WIB", status: "Process" },
  { id: 5, number: "EO031111628", eventDate: overviewDate, group: "Kandil Jaya Timur", arrivalDate: overviewDate, pax: 150, gate: "09.00 WIB", status: "Draft" },
];
