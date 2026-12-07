import type { TicketAdjustmentRow } from "../../types";

export type DepositRow = TicketAdjustmentRow & {
  salesPerson: string;
  groupName: string;
  arrivalDate: string;
};
