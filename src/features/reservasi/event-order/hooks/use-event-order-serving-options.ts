import { useEffect, useState } from "react";
import { toast } from "@/components/ui/toast";
import { getApiErrorMessage } from "@/lib/api-error";
import { getMasterLokasiPenyajian } from "@/features/master/lokasi-penyajian/service/lokasi-penyajian-service";
import type { LokasiPenyajianRecord } from "@/features/master/lokasi-penyajian/types/lokasi-penyajian";
import { getFoodServingTypes } from "../../service/reservasi-service";
import type { FoodServingType } from "../../types/reservasi";

export function useEventOrderServingOptions(open: boolean, servingLocationOnly: boolean, usesServingAllocations: boolean) {
    const [lokasiPenyajianOptions, setLokasiPenyajianOptions] =
        useState<LokasiPenyajianRecord[]>([]);

    const [loadingLokasiPenyajian, setLoadingLokasiPenyajian] = useState(false);
    const [locationLoadFailed, setLocationLoadFailed] = useState(false);

    const [foodServingTypes, setFoodServingTypes] = useState<FoodServingType[]>([]);
    const [loadingFoodServingTypes, setLoadingFoodServingTypes] = useState(false);

    // Ambil Master Lokasi Penyajian.
    useEffect(() => {
        if (!open) return;

        const controller = new AbortController();

        const fetchLokasiPenyajian = async () => {
            try {
                setLoadingLokasiPenyajian(true);

                setLocationLoadFailed(false);
                const locations: LokasiPenyajianRecord[] = [];
                let lastPage = 1;

                for (let page = 1; page <= lastPage; page += 1) {
                    const response = await getMasterLokasiPenyajian(
                        { page, per_page: 100 },
                        controller.signal,
                    );
                    locations.push(...response.data.filter((item) => item.is_active));
                    lastPage = response.meta?.last_page ?? 1;
                }

                if (!controller.signal.aborted) setLokasiPenyajianOptions(locations);
            } catch (error) {
                if (!controller.signal.aborted) {
                    setLocationLoadFailed(true);
                    console.error(
                        "Gagal mengambil lokasi penyajian:",
                        error,
                    );
                    toast.add({
                        title: "Gagal memuat lokasi penyajian",
                        description: getApiErrorMessage(error, "") || undefined,
                        type: "error",
                    });
                }
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingLokasiPenyajian(false);
                }
            }
        };

        void fetchLokasiPenyajian();

        return () => controller.abort();
    }, [open]);

    useEffect(() => {
        if (!open || servingLocationOnly || !usesServingAllocations) return;

        const controller = new AbortController();
        async function loadFoodServingTypes() {
            setLoadingFoodServingTypes(true);
            try {
                const options = await getFoodServingTypes(controller.signal);
                if (!controller.signal.aborted) setFoodServingTypes(options);
            } catch (error) {
                if (!controller.signal.aborted) {
                    toast.add({
                        title: "Gagal memuat jenis penyajian",
                        description: getApiErrorMessage(error, "") || undefined,
                        type: "error",
                    });
                }
            } finally {
                if (!controller.signal.aborted) setLoadingFoodServingTypes(false);
            }
        }

        void loadFoodServingTypes();
        return () => controller.abort();
    }, [open, servingLocationOnly, usesServingAllocations]);

    return {
        lokasiPenyajianOptions,
        loadingLokasiPenyajian,
        locationLoadFailed,
        foodServingTypes,
        loadingFoodServingTypes,
    };
}
