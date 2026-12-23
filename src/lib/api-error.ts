import axios from "axios";

type ApiErrorResponse = {
  message?: unknown;
  error?: unknown;
  errors?: unknown;
};

export function getApiResponseErrorMessage(
  response: ApiErrorResponse | null | undefined,
  fallback: string,
): string {
  const errors = response?.errors;
  const validationErrors = errors && typeof errors === "object"
    ? Object.values(errors).flat()
    : [errors];
  const messages = [response?.message, response?.error, ...validationErrors]
    .filter((message): message is string => typeof message === "string" && Boolean(message.trim()))
    .map((message) => message.trim());

  return [...new Set(messages)].join("\n") || fallback;
}

export const getApiErrorMessage = (
  error: unknown,
  fallback: string,
) => {
  const defaultMessage = error instanceof Error && error.message.trim() ? error.message : fallback;
  if (axios.isAxiosError<ApiErrorResponse>(error)) {
    return getApiResponseErrorMessage(error.response?.data, defaultMessage);
  }

  return defaultMessage;
};
