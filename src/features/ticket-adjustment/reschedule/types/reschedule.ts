import type { TicketAdjustmentRow } from "../../types";

export type RescheduleRow = TicketAdjustmentRow & {
  salesPerson: string;
  groupName: string;
  arrivalDate: string;
};
