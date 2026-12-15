import type { IrOrderItem } from "../hooks/use-ir-order-items";
import type { EventOrderPackageRequest } from "../../types/reservasi";

export const servingTypeOptions = ["Box", "Buffet", "Family Style", "Platter"];

export type IrPackageServing = Pick<EventOrderPackageRequest, "time" | "servingType" | "locationName" | "description"> & {
    locationDetail?: string | null;
};

const packageHeader = "Paket invoice #";
const clockTime = /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/;

export const formatIrPackageRequests = (requests: EventOrderPackageRequest[]) =>
    requests.map(({ id, name, time, servingType, locationName, description }) => [
        `${packageHeader}${id}`,
        `Nama Paket: ${name}`,
        `Penyajian: ${servingType}`,
        `Jam Penyajian: ${time}`,
        `Tempat Penyajian: ${locationName}`,
        `Detail Menu: ${description.trim()}`,
    ].join("\n")).join("\n\n");

export const readIrPackageRequests = (description: string | null, items: IrOrderItem[]) => {
    const requests = new Map<IrOrderItem["id"], IrPackageServing>();
    const text = description?.replace(/\r\n/g, "\n") ?? "";
    if (!text || items.length === 0) return { requests, remainingDescription: text };

    const sections = text.split(/(?:^|\n\n)(?=Paket invoice #[^\n]+\nNama Paket: )/);
    if (sections.length > 1 || sections[0].startsWith(packageHeader)) {
        const remaining = sections.filter((section) => {
            const match = section.match(/^Paket invoice #([^\n]+)\nNama Paket: [^\n]*\nPenyajian: ([^\n]*)\nJam Penyajian: ([^\n]*)\nTempat Penyajian: ([^\n]*)\nDetail Menu: ([\s\S]*)$/);
            if (!match) return Boolean(section.trim());

            const [, invoiceItemId, servingType, time, locationName, menu] = match;
            const item = items.find((line) => String(line.invoice_item_id ?? line.id) === invoiceItemId);
            if (!item) return true;

            requests.set(item.id, { servingType, time, locationName, description: menu.trim() });
            return false;
        });
        return { requests, remainingDescription: remaining.join("\n\n") };
    }

    // Reservasi terdahulu menyimpan nama paket dan informasi penyajian tanpa label field.
    const remaining = text.split(/\n\n+/).filter((section) => {
        if (section.startsWith("Jam penyajian per paket\n")) {
            const lines = section.split("\n").slice(1);
            let matchedLines = 0;
            for (const line of lines) {
                const match = line.match(/^(.*) \(([^)]+)\)$/);
                const item = items.find((entry) => entry.product_name === match?.[1] && !requests.has(entry.id));
                if (item && match && clockTime.test(match[2])) {
                    requests.set(item.id, { time: match[2], servingType: "", locationName: "", description: "" });
                    matchedLines += 1;
                }
            }
            return matchedLines !== lines.length;
        }

        const [name, serving = "", ...menu] = section.split("\n");
        const item = items.find((line) => line.product_name === name && !requests.has(line.id));
        if (!item || !serving) return true;

        const fields = serving.split(/\s+[?·]\s+/).map((field) => field.trim());
        const time = fields.find((field) => clockTime.test(field)) ?? "";
        const servingType = fields.find((field) => servingTypeOptions.includes(field)) ?? "";
        if (fields.length === 1 && !time && !servingType) return true;

        const locationName = fields.filter((field) => field !== time && field !== servingType).join(" · ");
        requests.set(item.id, { time, servingType, locationName, description: menu.join("\n").trim() });
        return false;
    });
    return { requests, remainingDescription: remaining.join("\n\n") };
};
