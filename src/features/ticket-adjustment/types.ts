export type TicketAdjustmentRow = {
  id: number | string;
  referenceNumber: string;
  salesPerson: string | null;
  groupName: string | null;
  arrivalDate: string | null;
  type: string | null;
  amount: number | string | null;
  status: string;
};
