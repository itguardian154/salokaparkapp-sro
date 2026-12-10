import { toast } from "@/components/ui/toast";
import { useEffect } from "react";

export function useErrorToast(message?: string) {
  useEffect(() => {
    if (!message) return;

    // Let the toast provider subscribe before publishing an error on mount.
    const timeout = window.setTimeout(() => {
      toast.add({ title: message, type: "error" });
    }, 0);

    return () => window.clearTimeout(timeout);
  }, [message]);
}
