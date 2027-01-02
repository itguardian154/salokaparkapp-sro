
import axios from "axios";
import API_URLS from "@/config/env";
import { getApiResponseErrorMessage } from "@/lib/api-error";
import type {
  ReservasiDetailResponse,
  ReservasiListResponse,
  ReservasiListParams,
  GenerateReservasiEventOrderResponse,
  CreateReservasi,
  CreateReservasiEventOrder,
  FoodServingType,
  ReservasiDetailEO,
  ArrivalDaySettlementPayload,
  UpdateEventOrderServingLocationPayload,
} from "../types/reservasi";
import { formatIrServingTime, getServingAllocations, IR_DEPARTMENT_ID, isIrMerchandiseOrder, isSavedIrMerchandiseOrder, isValidServingId } from "../event-order/utils/ir-serving-locations";
import { formatEventOrderDescription, isEventOrderRefundEnabled } from "../utils/reservasi";

export { getActivePaymentMethods as getReservasiSettlementPaymentMethods } from "@/features/konfigurasi/metode/service/payment-method";

const reservasiUrl = `${API_URLS.sro}sales-orders`;

const getAuthHeaders = () => {
  const token = localStorage.getItem("token");

  if (!token) {
    throw new Error("Token tidak ditemukan. Silakan login kembali.");
  }

  return {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };
};

export async function createArrivalDaySettlement(
  invoiceId: number,
  payload: ArrivalDaySettlementPayload,
): Promise<void> {
  const { data } = await axios.post<{ success?: boolean; message?: string; error?: string }>(
    `${API_URLS.sro}invoices/${invoiceId}/arrival-day-settlements`,
    payload,
    { headers: getAuthHeaders() },
  );
  if (data?.success === false) {
    throw new Error(getApiResponseErrorMessage(data, "Pelunasan gagal disimpan."));
  }
}

export async function getFoodServingTypes(signal?: AbortSignal): Promise<FoodServingType[]> {
  const options: FoodServingType[] = [];
  const headers = getAuthHeaders();
  let lastPage = 1;

  for (let page = 1; page <= lastPage; page += 1) {
    const { data } = await axios.get<{ data: FoodServingType[]; meta: { last_page: number } }>(
      `${API_URLS.sro}food-serving-types`,
      { headers, signal, params: { page, per_page: 100 } },
    );
    options.push(...data.data);
    lastPage = data.meta.last_page;
  }

  return options;
}

type EventOrderServingLocation = Partial<Pick<
  ReservasiDetailEO, "location_id" | "location_detail" | "location" | "serving_locations"
>>;

export const updateSavedReservasiEventOrder = async (
  order: ReservasiDetailEO,
  payload: Partial<CreateReservasiEventOrder>,
) => {
  const {
    is_refund, description, refund_amount, refund_bank_name,
    refund_bank_branch, refund_account_number, refund_account_name,
    refund_account_phone, shopping_voucher, voucher_tour_leader, meal_voucher,
    ticket_print_date, serving_time,
  } = payload;
  const edited = {
    description,
    ...(order.department_id === "DP013" && {
      is_refund: is_refund === undefined ? undefined : String(is_refund),
      refund_amount, refund_bank_name, refund_bank_branch,
      refund_account_number, refund_account_name, refund_account_phone,
      shopping_voucher, voucher_tour_leader, meal_voucher, ticket_print_date,
    }),
    ...(order.department_id === IR_DEPARTMENT_ID && !isSavedIrMerchandiseOrder(order) && {
      serving_time: serving_time === undefined ? undefined : formatIrServingTime(serving_time) || null,
    }),
  };
  const existing = {
    ...order,
    is_refund: isEventOrderRefundEnabled(order.is_refund) ? "1" : "0",
    description: order.department_id === "DP013"
      ? formatEventOrderDescription(order.description, order.refund_description)
      : order.description,
    refund_amount: order.refund_amount ?? 0,
    serving_time: formatIrServingTime(order.serving_time) || null,
  };
  const comparable = (value: unknown): string => JSON.stringify(value, (_key, entry: unknown) => {
    if (entry == null || entry === "") return null;
    if (Array.isArray(entry)) return entry.length ? entry : null;
    if (typeof entry === "number") return String(entry);
    if (typeof entry === "object") {
      return Object.fromEntries(Object.entries(entry).sort(([first], [second]) => first.localeCompare(second)));
    }
    return entry;
  });
  const fields = Object.fromEntries(
    (Object.keys(edited) as (keyof typeof edited)[])
      .filter((key) => edited[key] !== undefined &&
        comparable(edited[key]) !== comparable(existing[key]))
      .map((key) => [key, edited[key]]),
  );
  const attachments = (payload.attachments ?? []).filter(
    (attachment): attachment is File => attachment instanceof File,
  );
  if (!attachments.length && !Object.keys(fields).length) return false;

  await axios.put(
    `${API_URLS.sro}event-orders/${order.id}`,
    attachments.length ? buildFormData({ ...fields, attachments }) : fields,
    { headers: getAuthHeaders() },
  );
  return true;
};

export const updateEventOrderServingLocation = async (
  eventOrderId: number,
  payload: UpdateEventOrderServingLocationPayload,
): Promise<EventOrderServingLocation> => {
  const response = await axios.put<{ data: EventOrderServingLocation }>(
    `${API_URLS.sro}event-orders/${eventOrderId}/serving-location`,
    payload,
    { headers: getAuthHeaders() },
  );
  return response.data.data;
};

const buildFormData = (payload: Record<string, unknown>): FormData => {
  const formData = new FormData();

  const appendValue = (
    key: string,
    value: unknown,
  ): void => {
    if (value === undefined) return;

    // File harus dikirim sebagai binary.
    if (value instanceof File) {
      formData.append(key, value, value.name);
      return;
    }

    if (value instanceof Blob) {
      formData.append(key, value);
      return;
    }

    // Array dikirim menggunakan index.
    if (Array.isArray(value)) {
      // Attachment hanya boleh berisi File.
      if (key.endsWith("[attachments]")) {
        value.forEach((file, index) => {
          if (file instanceof File) {
            formData.append(
              `${key}[${index}]`,
              file,
              file.name,
            );
          }
        });

        return;
      }

      value.forEach((item, index) => {
        appendValue(`${key}[${index}]`, item);
      });

      return;
    }

    // Object dikirim menggunakan nested key.
    if (
      typeof value === "object" &&
      value !== null &&
      !(value instanceof Date)
    ) {
      Object.entries(value).forEach(([childKey, childValue]) => {
        appendValue(`${key}[${childKey}]`, childValue);
      });

      return;
    }

    // Date dikonversi ke format string.
    if (value instanceof Date) {
      formData.append(key, value.toISOString());
      return;
    }

    // Null dikirim sebagai string kosong.
    if (value === null) {
      formData.append(key, "");
      return;
    }

    formData.append(key, String(value));
  };

  Object.entries(payload).forEach(([key, value]) => {
    appendValue(key, value);
  });

  return formData;
};

// GET LIST RESERVASI
export const getReservasi = async (
  params: ReservasiListParams,
  signal?: AbortSignal,
): Promise<ReservasiListResponse> => {
  const response = await axios.get<ReservasiListResponse>(
    reservasiUrl,
    {
      params,
      signal,
      headers: getAuthHeaders(),
    },
  );

  return response.data;
};

// GET DETAIL RESERVASI
export const getReservasiDetail = async (
  id: string,
  signal?: AbortSignal,
) => {
  const response = await axios.get<ReservasiDetailResponse>(
    `${reservasiUrl}/${id}`,
    {
      signal,
      headers: getAuthHeaders(),
    },
  );

  const { created_tickets_count, uncreated_ticket_count, ...detail } = response.data.data;
  return {
    ...detail,
    ticket_created_count: Number(created_tickets_count ?? detail.ticket_created_count ?? 0),
    uncreated_ticket_count: uncreated_ticket_count == null ? null : Number(uncreated_ticket_count),
  };
};

export const downloadReservasiPdf = async (
  id: string,
  signal?: AbortSignal,
): Promise<Blob> => {
  const { data } = await axios.get<Blob>(`${reservasiUrl}/${encodeURIComponent(id)}/pdf`, {
    responseType: "blob",
    signal,
    headers: {
      ...getAuthHeaders(),
      Accept: "application/pdf",
    },
  });

  if (!data.size || !(await data.slice(0, 1024).text()).includes("%PDF-")) {
    throw new Error("Server tidak mengembalikan file PDF reservasi yang valid.");
  }

  return data;
};

// CREATE RESERVASI
const serializeEventOrder = ({
  serving_location: _servingLocation,
  serving_locations,
  location_id,
  location_detail,
  serving_type: _servingType,
  serving_time,
  description,
  refund_description,
  attachments,
  ...order
  }: CreateReservasiEventOrder, orderIndex: number) => {
  const isFinance = order.department_id === "DP013";
  const isIR = order.department_id === IR_DEPARTMENT_ID;
  const requiresServing = isIR && !isIrMerchandiseOrder({ ...order, serving_locations });
  const usesServingLocations = requiresServing &&
    (serving_locations != null || (order.product_id != null && order.quantity != null));
  const allocations = usesServingLocations ? getServingAllocations(
    serving_locations?.length ? serving_locations : [{
      location_id,
      location_detail,
      quantity: order.quantity ?? "",
      serving_type_id: null,
    }],
    order.quantity,
  ) : undefined;

  const invalidLocationIndex = allocations?.findIndex((allocation) =>
    !isValidServingId(allocation.location_id) || !isValidServingId(allocation.serving_type_id),
  );
  if (invalidLocationIndex !== undefined && invalidLocationIndex >= 0) {
    throw new Error(`Isi tempat dan jenis penyajian untuk lokasi ${invalidLocationIndex + 1} di EO ${orderIndex + 1}.`);
  }

  return {
    ...order,
    description: isFinance
      ? formatEventOrderDescription(description, refund_description)
      : description,
    serving_locations: allocations?.map((allocation) => ({
      location_id: allocation.location_id,
      location_detail: allocation.location_detail?.trim() ?? "",
      quantity: allocation.quantity,
      serving_type_id: allocation.serving_type_id,
    })),
    serving_time: requiresServing ? serving_time || undefined : undefined,
    attachments: (attachments ?? []).filter(
      (attachment): attachment is File => attachment instanceof File,
    ),
  };
};

// Event Order Penambahan Diluar Departemen Terkait
export const createReservasiEventOrder = async (
  salesOrderId: number,
  payload: CreateReservasiEventOrder,
): Promise<void> => {
  const { department_id, department_name, description, attachments } = payload;
  const formData = buildFormData({
    department_id,
    department_name,
    description,
    attachments: (attachments ?? []).filter((attachment) => attachment instanceof File),
  });
  await axios.post(
    `${reservasiUrl}/${salesOrderId}/event-orders`,
    formData,
    {
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "multipart/form-data",
      },
    },
  );
};

export const createReservasi = async (
  payload: CreateReservasi,
) => {
  const eventOrders = payload.event_orders.map(serializeEventOrder);
  const formData = buildFormData({ ...payload, event_orders: eventOrders });

  const response = await axios.post<ReservasiDetailResponse>(
    reservasiUrl,
    formData,
    {
      headers: {
        ...getAuthHeaders(),
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return response.data.data;
};

// GENERATE EVENT ORDER
export const generateEventOrders = async (
  invoiceId: number,
): Promise<GenerateReservasiEventOrderResponse> => {
  const response = await axios.get<GenerateReservasiEventOrderResponse>(
    `${reservasiUrl}/event-orders/generate`,
    {
      params: {
        invoice_id: invoiceId,
      },
      headers: getAuthHeaders(),
    },
  );

  return response.data;
};

// UPDATE RESERVASI
export const updateReservasi = async (
  id: string,
  payload: FormData,
) => {
  const response = await axios.put<ReservasiDetailResponse>(
    `${reservasiUrl}/${id}`,
    payload,
    {
      headers: getAuthHeaders(),
    },
  );

  return response.data.data;
};

