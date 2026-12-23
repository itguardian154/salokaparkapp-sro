import axios from "axios";
import type { TicketErrorResponse } from "../types/tiket";

export const getTicketResponseErrorMessage = (
    response: TicketErrorResponse | null | undefined,
    fallback: string,
): string => {
    const messages = [
        response?.message,
        response?.error,
        ...Object.values(response?.errors ?? {}).flat(),
    ].filter((message): message is string => typeof message === "string" && Boolean(message.trim()));

    return [...new Set(messages.map((message) => message.trim()))].join(" ") || fallback;
};

export const getTicketErrorMessage = (error: unknown, fallback: string): string => {
    const defaultMessage = error instanceof Error && error.message.trim() ? error.message : fallback;
    if (axios.isAxiosError<TicketErrorResponse>(error)) {
        return getTicketResponseErrorMessage(error.response?.data, defaultMessage);
    }
    return defaultMessage;
};
