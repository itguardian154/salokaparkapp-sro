import DetailActionFooter from "@/components/detail-page/detail-action-footer";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { Check, Loader2, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { approveReschedule, canApproveReschedule } from "../service/reschedule-service";
import type { RescheduleDetail } from "../types/reschedule";

type ApproveRescheduleProps = {
  id: RescheduleDetail["id"];
  referenceNumber: string;
  onRefresh: () => void;
};

export default function ApproveReschedule({ id, referenceNumber, onRefresh }: ApproveRescheduleProps) {
  const [permission, setPermission] = useState<"allowed" | "denied" | "error">();
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);

  useEffect(() => {
    const controller = new AbortController();

    async function checkPermission() {
      try {
        const allowed = await canApproveReschedule(id, controller.signal);
        if (!controller.signal.aborted) setPermission(allowed ? "allowed" : "denied");
      } catch (error) {
        if (controller.signal.aborted) return;
        setPermission("error");
        toast.add({
          title: "Gagal memeriksa izin approval reschedule",
          description: error instanceof Error ? error.message : undefined,
          type: "error",
        });
      }
    }

    void checkPermission();
    return () => controller.abort();
  }, [id, attempt]);

  async function handleApprove() {
    if (permission !== "allowed" || submitLock.current) return;
    submitLock.current = true;
    setSubmitting(true);
    try {
      const result = await approveReschedule(id);
      toast.add({ title: "Approval reschedule berhasil", description: result.message, type: "success" });
    } catch (error) {
      toast.add({
        title: "Approval reschedule gagal",
        description: error instanceof Error ? error.message : undefined,
        type: "error",
      });
    } finally {
      submitLock.current = false;
      setSubmitting(false);
      setOpen(false);
      onRefresh();
    }
  }

  if (permission === "error") {
    return (
      <DetailActionFooter actions={[{
        id: "retry-approval-permission",
        label: "Cek Ulang Izin",
        icon: <RotateCw size={15} aria-hidden="true" />,
        variant: "outline",
        onClick: () => {
          setPermission(undefined);
          setAttempt((current) => current + 1);
        },
      }]} />
    );
  }

  if (permission !== "allowed") return null;

  return (
    <>
      <DetailActionFooter actions={[{
        id: "approve-reschedule",
        label: submitting ? "Memproses..." : "Approve",
        icon: <Check size={15} aria-hidden="true" />,
        variant: "success",
        mobileColor: "bg-emerald-600",
        disabled: submitting,
        onClick: () => setOpen(true),
      }]} />
      <Dialog open={open} onOpenChange={(nextOpen) => {
        if (!submitLock.current) setOpen(nextOpen);
      }}>
        <DialogContent
          className="z-[110]"
          overlayClassName="z-[110]"
          showCloseButton={!submitting}
        >
          <DialogHeader>
            <DialogTitle>Approve Reschedule</DialogTitle>
            <DialogDescription>Setujui pengajuan {referenceNumber}?</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} disabled={submitting}>
              Batal
            </Button>
            <Button type="button" variant="success" onClick={() => void handleApprove()} disabled={submitting}>
              {submitting && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
              {submitting ? "Menyetujui..." : "Ya, Approve"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
