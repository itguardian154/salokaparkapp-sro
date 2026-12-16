import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import { toast } from "@/components/ui/toast";

import {
  getInvoiceConfiguration,
  saveInvoiceConfiguration,
} from "../service/configuration-service";

import { validateInvoiceConfigurationValues } from "../schemas/configuration-schema";

import type {
  InvoiceConfigurationKey,
  InvoiceConfigurationValues,
} from "../types/configuration";

type ConfigurationErrorResponse = {
  message?: string;
  errors?: Record<string, string | string[]>;
};

function addConfigurationToast(options: {
  title: string;
  description: string;
  type: "success" | "error";
  timeout: number;
}) {
  const toastId = toast.add(options);
  window.setTimeout(() => toast.close(toastId), options.timeout);
}

function getConfigurationErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ConfigurationErrorResponse>(error)) {
    const response = error.response?.data;

    const validationErrors = Object.values(response?.errors ?? {}).flatMap(
      (messages) => Array.isArray(messages) ? messages : [messages],
    );

    if (validationErrors.length > 0) {
      return `${response?.message ?? "Validasi gagal."} ${validationErrors.join(" ")}`;
    }

    if (response?.message) return response.message;
  }

  return error instanceof Error
    ? error.message
    : "Gagal menyimpan konfigurasi.";
}

export default function useInvoiceConfigurations(
  key: InvoiceConfigurationKey,
) {
  const [values, setValues] = useState<InvoiceConfigurationValues>({});
  const [savedValues, setSavedValues] = useState<InvoiceConfigurationValues>({});
  const [hasConfiguration, setHasConfiguration] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<InvoiceConfigurationKey, string>>
  >({});

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const configuration = await getInvoiceConfiguration(key);
      const loadedValues = { [key]: configuration?.value ?? "" };

      setValues(loadedValues);
      setSavedValues(loadedValues);
      setHasConfiguration(configuration !== undefined || !configuration);
    } catch (requestError: unknown) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Gagal memuat konfigurasi.",
      );
    } finally {
      setLoading(false);
    }
  }, [key]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = (key: InvoiceConfigurationKey, value: string) => {
    setValues((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => ({ ...current, [key]: undefined }));
  };

  const cancel = () => {
    setValues(savedValues);
    setError("");
    setFieldErrors({});
  };

  const save = async () => {
    const validationErrors = validateInvoiceConfigurationValues(values);

    if (Object.keys(validationErrors).length > 0) {
      setFieldErrors(validationErrors);
      return false;
    }

    setSaving(true);
    setError("");
    setFieldErrors({});

    try {
      await saveInvoiceConfiguration({ key, value: values[key] ?? "" });

      addConfigurationToast({
        title: "Konfigurasi tagihan berhasil disimpan",
        description: "Pengaturan tagihan sudah diperbarui.",
        type: "success",
        timeout: 4000,
      });

      setSavedValues(values);
      setHasConfiguration(true);
      return true;
    } catch (requestError: unknown) {
      const message = getConfigurationErrorMessage(requestError);

      addConfigurationToast({
        title: "Konfigurasi tagihan gagal disimpan",
        description: message,
        type: "error",
        timeout: 6000,
      });

      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    hasConfiguration,
    values,
    update,
    load,
    loading,
    saving,
    error,
    fieldErrors,
    save,
    cancel,
  };
}
