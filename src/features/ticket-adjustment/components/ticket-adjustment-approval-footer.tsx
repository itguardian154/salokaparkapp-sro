import DetailActionFooter, { type DetailAction } from "@/components/detail-page/detail-action-footer";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { Check, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import {
  approveTicketAdjustment,
  canApproveTicketAdjustment,
  type TicketAdjustmentApprovalDocument,
} from "../service/ticket-adjustment-approval";

type TicketAdjustmentApprovalFooterProps = {
  document: TicketAdjustmentApprovalDocument;
  id: number | string;
  referenceNumber: string;
  actions?: DetailAction[];
  checkApproval?: boolean;
  inline?: boolean;
  onRefresh: () => void;
};

const documentLabels: Record<TicketAdjustmentApprovalDocument, string> = {
  TicketRescheduleRequest: "Reschedule",
  DepositSource: "Deposit",
};

function ApprovalFooterActions({ actions, inline }: { actions: DetailAction[]; inline: boolean }) {
  return inline ? (
    <div className="flex flex-wrap items-center justify-end gap-2 border-t px-5 py-3">
      {actions.map((action) => (
        <Button
          key={action.id}
          type="button"
          variant={action.variant || "blue"}
          disabled={action.disabled}
          onClick={action.onClick}
        >
          {action.icon}
          {action.label}
        </Button>
      ))}
    </div>
  ) : <DetailActionFooter actions={actions} />;
}

export default function TicketAdjustmentApprovalFooter({
  document,
  id,
  referenceNumber,
  actions = [],
  checkApproval = true,
  inline = false,
  onRefresh,
}: TicketAdjustmentApprovalFooterProps) {
  const label = documentLabels[document];
  const [permission, setPermission] = useState<"allowed" | "denied" | "error">();
  const [attempt, setAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const permissionRequest = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!checkApproval) return;
    const controller = new AbortController();
    permissionRequest.current = controller;

    async function checkPermission() {
      try {
        const allowed = await canApproveTicketAdjustment(document, id, controller.signal);
        if (!controller.signal.aborted) setPermission(allowed ? "allowed" : "denied");
      } catch (error) {
        if (controller.signal.aborted) return;
        setPermission("error");
        toast.add({
          title: `Gagal memeriksa izin approval ${label}`,
          description: error instanceof Error ? error.message : undefined,
          type: "error",
        });
      }
    }

    void checkPermission();
    return () => controller.abort();
  }, [checkApproval, document, id, label, attempt]);

  async function handleApprove() {
    const signal = permissionRequest.current?.signal;
    if (!checkApproval || permission !== "allowed" || submitLock.current || !signal || signal.aborted) return;
    submitLock.current = true;
    let confirmed = false;
    try {
      const confirmation = await Swal.fire({
        title: "Konfirmasi Approval",
        text: `Yakin ingin menyetujui ${label.toLowerCase()} ${referenceNumber || "ini"}?`,
        confirmButtonText: "Ya, Approve",
        confirmButtonColor: "#107254",
        icon: "question",
        showCancelButton: true,
        cancelButtonText: "Batal",
        cancelButtonColor: "var(--color-red-500)",
        reverseButtons: true,
      });

      if (!confirmation.isConfirmed || signal.aborted) return;

      confirmed = true;
      setSubmitting(true);
      const result = await approveTicketAdjustment(document, id);
      if (!signal.aborted) {
        toast.add({ title: `Approval ${label} berhasil`, description: result.message, type: "success" });
      }
    } catch (error) {
      if (!signal.aborted) {
        toast.add({
          title: `Approval ${label} gagal`,
          description: error instanceof Error ? error.message : undefined,
          type: "error",
        });
      }
    } finally {
      submitLock.current = false;
      if (confirmed && !signal.aborted) {
        setSubmitting(false);
        onRefresh();
      }
    }
  }

  const footerActions = [...actions];
  if (checkApproval && permission === "error") {
    footerActions.push({
      id: "retry-approval-permission",
      label: "Cek Ulang Izin",
      icon: <RotateCw size={15} aria-hidden="true" />,
      variant: "outline",
      onClick: () => {
        setPermission(undefined);
        setAttempt((current) => current + 1);
      },
    });
  }

  if (!checkApproval || permission !== "allowed") {
    return footerActions.length > 0 ? <ApprovalFooterActions actions={footerActions} inline={inline} /> : null;
  }

  const approveAction: DetailAction = {
    id: "approve-ticket-adjustment",
    label: submitting ? "Memproses..." : "Approve",
    icon: <Check size={15} aria-hidden="true" />,
    variant: "success",
    mobileColor: "bg-emerald-600",
    disabled: submitting,
    onClick: () => void handleApprove(),
  };

  return <ApprovalFooterActions actions={[...footerActions, approveAction]} inline={inline} />;
}
