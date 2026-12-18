import type {
  ArrivalControlData,
  ArrivalGroup,
} from "../types/arrival-control";

export const toArrivalGroup = (
  detail: ArrivalControlData["details"][number],
): ArrivalGroup => {
  const { arrival_control: arrival, food_serving_status: food } = detail;

  return {
    id: detail.sales_order_id,
    salesOrderNumber: detail.sales_order_number,
    customerName: detail.customer.name,
    city: detail.customer.city_name ?? "",
    contactPerson: detail.customer.contact_person,
    totalTickets: detail.ticket_summary.total,
    enteredTickets: detail.ticket_summary.checked_in,
    arrivalStatus: arrival?.status ?? "not_arrived",
    cateringStatus: food?.status ?? null,
  };
};
