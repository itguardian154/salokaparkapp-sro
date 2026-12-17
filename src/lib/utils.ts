import dayjs from "dayjs";

export { cn } from "cn";

export type DateInput = string | number | Date | null | undefined;
export type CurrencyInput = string | number | null | undefined;

export const onlyDigits = (value: string): string => value.replace(/\D/g, "");

export const formatTanggal = (
  date: DateInput,
  format = "DD-MM-YYYY",
): string => {
  if (date === null || date === undefined || date === "") return "-";

  const parsedDate = dayjs(date);
  return parsedDate.isValid() ? parsedDate.format(format) : "-";
};

export const formatDateTime = (
  date: DateInput,
  format = "DD-MM-YYYY HH:mm:ss",
): string => {
  if (date === null || date === undefined || date === "") return "-";

  const parsedDate = dayjs(date);
  return parsedDate.isValid() ? parsedDate.format(format) : "-";
};

export const formatRupiah = (
  value: CurrencyInput,
  withPrefix = true,
): string => {
  if (value === null || value === undefined || value === "") return "-";

  const number = Number(value);
  if (!Number.isFinite(number)) return "-";

  const formatted = number.toLocaleString("id-ID");
  return withPrefix ? `Rp ${formatted}` : formatted;
};

export function formatRupiahInput(value: string): string {
  if (!value) return "";

  const decimal = /^(\d+)\.(\d*)$/.exec(value);
  return decimal ? `${formatRupiah(decimal[1])},${decimal[2]}` : formatRupiah(value);
}

export function parseRupiahInput(value: string): string | null {
  const normalized = value.replace(/^Rp\s*/i, "").replace(/[.\s]/g, "").replace(",", ".");
  if (normalized === "") return "";

  const amount = normalized.startsWith(".") ? `0${normalized}` : normalized;
  const [whole] = amount.split(".");
  return /^\d+(?:\.\d*)?$/.test(amount) && Number.isSafeInteger(Number(whole)) ? amount : null;
}
