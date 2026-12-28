import { useId } from "react";
import { Field, FieldLabel } from "@/components/ui/field";
import { WhatsAppVerificationInput } from "@/features/whatsapp/components/whatsapp-verification-input";
import { useWhatsAppVerification } from "@/features/whatsapp/hooks/use-whatsapp-verification";
import { sanitizeAgentPhoneInput } from "../schemas/master-agen-schema";

type AgentWhatsAppFieldProps = {
  value: string;
  onChange: (value: string) => void;
  onVerified: (value: string) => void;
  disabled: boolean;
  alreadyVerified?: boolean;
  error?: string;
};

export function AgentWhatsAppField({
  value,
  onChange,
  onVerified,
  disabled,
  alreadyVerified = false,
  error,
}: AgentWhatsAppFieldProps) {
  const id = useId();
  const verification = useWhatsAppVerification(value, onVerified);

  return (
    <Field>
      <FieldLabel htmlFor={id}>
        WhatsApp <span className="text-xs text-red-500">*</span>
      </FieldLabel>
      <WhatsAppVerificationInput
        id={id}
        value={value}
        onChange={onChange}
        verification={
          alreadyVerified ? { ...verification, status: "verified" } : verification
        }
        sanitize={sanitizeAgentPhoneInput}
        placeholder="Contoh: 6281234567890"
        disabled={disabled}
        invalid={Boolean(error)}
      />
      {error && <p className="text-sm text-red-500">{error}</p>}
    </Field>
  );
}
