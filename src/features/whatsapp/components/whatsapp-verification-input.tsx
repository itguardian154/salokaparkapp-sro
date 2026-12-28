import { Check, LoaderCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { onlyDigits } from "@/lib/utils";
import type { useWhatsAppVerification } from "../hooks/use-whatsapp-verification";

type WhatsAppVerificationInputProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  verification: ReturnType<typeof useWhatsAppVerification>;
  placeholder?: string;
  readOnly?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  sanitize?: (value: string) => string;
};

const statusMessages = {
  idle: "Verifikasi nomor WhatsApp sebelum menyimpan.",
  checking: "Memeriksa nomor WhatsApp…",
  verified: "Nomor WhatsApp terverifikasi.",
  invalid: "Nomor ini tidak terdaftar di WhatsApp.",
  error: "Verifikasi WhatsApp gagal. Silakan coba lagi.",
};

export function WhatsAppVerificationInput({
  id,
  value,
  onChange,
  verification,
  placeholder,
  readOnly,
  disabled,
  invalid = false,
  sanitize = onlyDigits,
}: WhatsAppVerificationInputProps) {
  const { status, canVerify, verify } = verification;
  const statusId = `${id}-verification-status`;
  const hasError = status === "invalid" || status === "error";
  const isInvalid = invalid || status === "invalid";
  const isChecking = status === "checking";
  const isVerified = status === "verified";
  const buttonLabel = isVerified
    ? "Terverifikasi"
    : isChecking
      ? "Memeriksa"
      : "Verifikasi";
  const ButtonIcon = isVerified ? Check : isChecking ? LoaderCircle : ShieldCheck;

  return (
    <div className="min-w-0 space-y-1">
      <div
        data-invalid={isInvalid}
        className="@container flex h-10 items-center rounded-xl border border-slate-200 focus-within:border-primer-40 focus-within:ring-4 focus-within:ring-primer-40/10 data-[invalid=true]:border-destructive dark:border-slate-700"
      >
        <Input
          id={id}
          className="h-full min-w-0 flex-1 rounded-e-none border-0 bg-transparent pe-2 focus:ring-0 disabled:bg-transparent dark:bg-transparent dark:disabled:bg-transparent"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          value={value}
          onChange={(event) => onChange(sanitize(event.target.value))}
          placeholder={placeholder}
          readOnly={readOnly}
          disabled={disabled}
          aria-invalid={isInvalid}
          aria-describedby={statusId}
        />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className={`h-full min-w-10 gap-1.5 rounded-none rounded-e-xl px-2 text-xs transition-none active:not-aria-[haspopup]:translate-y-0 @min-[12rem]:min-w-28 ${
            isVerified
              ? "bg-emerald-50 text-emerald-700 disabled:opacity-100 dark:bg-emerald-950 dark:text-emerald-300"
              : "bg-primer-60 text-white hover:bg-primer-80 dark:hover:bg-primer-80"
          }`}
          disabled={disabled || !canVerify || isChecking || isVerified}
          aria-label={`${buttonLabel} WhatsApp`}
          title={buttonLabel}
          onClick={verify}
        >
          <ButtonIcon aria-hidden="true" className="size-3.5" />
          <span className="hidden @min-[12rem]:inline">{buttonLabel}</span>
        </Button>
      </div>
      <p
        id={statusId}
        role="status"
        className={
          hasError ? "text-xs text-destructive" : "text-xs text-muted-foreground"
        }
      >
        {statusMessages[status]}
      </p>
    </div>
  );
}
