import axios from "axios";

export const getTicketErrorMessage = (error: unknown, fallback: string): string => {
    if (axios.isAxiosError(error)) {
        const message = error.response?.data?.message;
        if (typeof message === "string") return message;
    }
    return error instanceof Error ? error.message : fallback;
};
