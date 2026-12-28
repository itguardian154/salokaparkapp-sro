import { useEffect, useRef, useState } from "react";
import { onlyDigits } from "@/lib/utils";
import { checkWhatsAppNumber } from "../service/whatsapp-service";

type VerificationStatus = "idle" | "checking" | "verified" | "invalid" | "error";

export function useWhatsAppVerification(
  value: string,
  onVerified?: (value: string) => void,
) {
  const phone = onlyDigits(value);
  const [result, setResult] = useState<{
    value: string;
    status: VerificationStatus;
  }>({ value, status: "idle" });
  const requestRef = useRef<AbortController | null>(null);
  const status = result.value === value ? result.status : "idle";

  if (result.value !== value) {
    setResult({ value, status: "idle" });
  }

  useEffect(() => {
    return () => {
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, [value]);

  const verify = async () => {
    if (!phone || status === "verified" || requestRef.current) return;

    const request = new AbortController();
    requestRef.current = request;
    setResult({ value, status: "checking" });

    let exists: boolean;
    try {
      exists = await checkWhatsAppNumber(phone, request.signal);
    } catch {
      if (!request.signal.aborted) {
        setResult({ value, status: "error" });
      }
      return;
    } finally {
      if (requestRef.current === request) requestRef.current = null;
    }

    if (request.signal.aborted) return;
    setResult({ value, status: exists ? "verified" : "invalid" });
    if (exists) onVerified?.(value);
  };

  return { status, canVerify: Boolean(phone), verify };
}
