import { useIrOrderItems } from "../event-order/hooks/use-ir-order-items";
import {
  IR_DEPARTMENT_ID,
  isSavedIrMerchandiseOrder,
} from "../event-order/utils/ir-serving-locations";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { ComponentProps } from "react";
import { Tabs } from "@base-ui/react/tabs";

import {
  FaCheckCircle,
  FaDownload,
  FaFileInvoice,
  FaTimes,
  FaUndo,
} from "react-icons/fa";
import { MdWorkHistory } from "react-icons/md";

import {
  Building2Icon,
  CalendarDays,
  ClipboardList,
  HandCoins,
  Printer,
  RefreshCw,
  Save,
  Signature,
  Ticket,
  TicketPlus,
  TriangleAlertIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { hasPermission } from "@/features/auth/utils/auth-storage";

import DetailActionFooter, {
  type DetailAction,
} from "@/components/detail-page/detail-action-footer";
import DetailPageLayout from "@/components/detail-page/detail-page-ayout";
import DetailSection from "@/components/detail-page/detail-section";
import SROHistoryApproval from "@/components/detail-page/history-approval";

import DetailOrderTable from "@/features/invoice/components/detail-order-table";
import DetailPaymentTable from "@/features/invoice/components/detail-payment-table";
import PaymentInformation from "@/features/invoice/components/payment-information";

import type { InvoiceOrder } from "@/features/invoice/types/invoice-order";
import type { ActivityItemData } from "@/components/activity/activity-item";

import { useDetailReservasi } from "../hooks/use-detail-reservasi";
import { useDownloadReservasiPdf } from "../hooks/use-download-reservasi-pdf";
import useReservasiApproval from "../hooks/use-reservasi-approval";
import { useDepartemen } from "@/features/departemen/hooks/use-departemen";
import { createReservasiEventOrder, getFoodServingTypes, updateEventOrderServingLocation, updateSavedReservasiEventOrder } from "../service/reservasi-service";
import { useReservasiTiket } from "../tiket/hooks/use-reservasi-tiket";

import {
  formatDate,
  formatTime,
  hasValue,
  mapInvoicePayments,
} from "../utils/reservasi";

import { isEligibleReservasi } from "../utils/view-revenue";

import type {
  ReservasiItem,
  ReservasiDetailEO,
  ReservasiActivity,
} from "../types/reservasi";

import { formatEventOrderDescription } from "../utils/reservasi";
import { formatIrPackageRequests } from "../event-order/utils/ir-package-requests";
import CreateEventOrderModal, { getServingLocationPayload } from "../event-order/components/create-event-order";
import ActivitySheet from "@/components/activity/activity-sheet";
import EventOrderContent from "../event-order/components/event-order-content";
import CreateTicketModal from "../tiket/components/buat-tiket";
import CetakTiketModal from "../tiket/components/cetak-tiket";
import DaftarTiket from "../tiket/components/daftar-tiket";
import TambahTiketOts from "../tiket/components/tambah-tiket-ots";
import BackToDraftReservasiModal from "./back-to-draft-reservasi";
import { ReservasiStatusBadge } from "./reservasi-badges";
import ReservasiInvoiceInfo, {
  ReservasiInfoItem,
} from "./reservasi-invoice-info";
import PelunasanReservasiModal from "./pelunasan-reservasi-modal";
import { FaPlus } from "react-icons/fa6";

const approvalActionLabels: Record<string, string> = {
  submit: "Dibuat oleh,",
  approve: "Disetujui oleh,",
  reject: "Ditolak oleh,",
  accept: "Diterima oleh,",
  back_to_draft: "Dikembalikan ke Draft oleh,",
};

const arrivalTypeBadges = new Map<
  string,
  { label: string; variant: ComponentProps<typeof Badge>["variant"] }
>([
  ["early", { label: "Early", variant: "warning" }],
  ["normal", { label: "Normal", variant: "success" }],
  ["late", { label: "Late", variant: "rose" }],
]);

const detailTabClassName = `
    flex min-h-12 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2
    text-center text-xs leading-tight font-semibold text-slate-600 transition-colors
    not-data-active:hover:bg-white not-data-active:hover:text-slate-900
    focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primer-80
    data-active:bg-primer-80 data-active:text-white data-active:shadow-sm
    sm:min-h-10 sm:flex-row sm:gap-2 sm:px-4 sm:text-sm
    dark:text-slate-300 dark:not-data-active:hover:bg-slate-700 dark:not-data-active:hover:text-white
    dark:focus-visible:outline-primer-40 dark:data-active:bg-primer-40 dark:data-active:text-slate-950
`;

// ==============================
// ACTIVITY LOG MAPPING
// ==============================

const mapReservasiActivityLogs = (
  activities: ReservasiActivity[] = [],
): ActivityItemData[] => {
  return activities.map((activity) => ({
    id: activity.id,
    primaryText: activity.user?.name ?? "System",
    secondaryText: activity.description,
    occurredAt: activity.created_at,
    occurredAtLabel: activity.created_at_human,
    changes: activity.changes ?? {},
    action: activity.event,
    detailText:
      activity.event?.toLowerCase() === "created"
        ? "Data reservasi berhasil ditambahkan."
        : undefined,
  }));
};

// ==============================
// MAIN COMPONENT
// ==============================

const DetailReservasi = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();

  const canCreateReservasi = hasPermission("sales-order.create");
  const canCreateTicket = hasPermission("sales-order-ticket.create");
  const canPrintTicket = hasPermission("sales-order-ticket.print");
  const canViewTicket = hasPermission("sales-order-ticket.view");
  const canDownloadReservasi = hasPermission("sales-order.download");
  const canCreateSettlement = hasPermission("payment.create_on_arrival");
  const canViewAddTicket = hasPermission("sales-order-ticket-addtional.view");

  const { detail, setDetail, loading, refreshDetail } = useDetailReservasi(id);

  const salesOrderId =
    detail && !loading && Number(id) === Number(detail.id)
      ? Number(detail.id)
      : null;
  const { downloadingPdf, handleDownloadPdf } = useDownloadReservasiPdf(
    salesOrderId,
    detail?.sales_order_number,
  );

  const departmentId = localStorage.getItem("idDepartemen");
  const isSalesDepartment = departmentId === "DP008";
  const [openBackToDraft, setOpenBackToDraft] = useState(false);
  const [settlementReservationId, setSettlementReservationId] = useState<
    number | null
  >(null);
  const [settlementRefresh, setSettlementRefresh] = useState<{
    reservationId: number;
    loading: boolean;
  } | null>(null);
  const settlementRefreshController = useRef<AbortController | null>(null);
  useEffect(() => () => settlementRefreshController.current?.abort(), [id]);
  const {
    canApprove,
    canAccept,
    canBackToDraft,
    processingApproval,
    handleApprovalAction,
  } = useReservasiApproval({
    salesOrderId,
    salesOrderNumber: detail?.sales_order_number,
    status: detail?.status,
    allowBackToDraft: isSalesDepartment,
    onSuccess: refreshDetail,
  });

  const [openActivity, setOpenActivity] = useState(false);

  // Modal tiket
  const [openCreateTicket, setOpenCreateTicket] = useState(false);

  const [openPrintTicket, setOpenPrintTicket] = useState(false);

  const [ticketTabVisited, setTicketTabVisited] = useState(false);
  const [additionTabVisited, setAdditionTabVisited] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "reservasi" | "tiket" | "add-tiket"
  >("reservasi");
  const {
    totalTicketCount,
    ticketCreatedCount,
    ticketPrintedCount,
    remainingCreateCount,
    showCreateTicket,
    showPrintTicket,
    ticketListVersion,
    refreshTickets,
    refreshCreatedTickets,
  } = useReservasiTiket({ id, detail, setDetail, refreshDetail });

  // Modal Event Order
  const [addingEventOrderFor, setAddingEventOrderFor] = useState<number | null>(null);
  const [savingEventOrder, setSavingEventOrder] = useState(false);
  const eventOrderRefreshController = useRef<AbortController | null>(null);
  useEffect(() => () => eventOrderRefreshController.current?.abort(), [id]);
  const showAddEventOrder = salesOrderId !== null && addingEventOrderFor === salesOrderId;
  const {
    departemen,
    searchDepartemen,
    setSearchDepartemen,
    loading: loadingDepartemen,
    error: departemenError,
  } = useDepartemen(showAddEventOrder);

  const [editingIrOrders, setEditingIrOrders] = useState<ReservasiDetailEO[]>(
    [],
  );

  // ==============================
  // DEPARTEMEN
  // ==============================

  const subDepartmentId = localStorage.getItem("id_sub_dept");

  const eligibleReservasi = isEligibleReservasi(departmentId, subDepartmentId);

  // ==============================
  // ACTIVITY LOGS
  // ==============================

  const activityLogs = useMemo(
    () => mapReservasiActivityLogs(detail?.activities ?? []),
    [detail?.activities],
  );

  // ==============================
  // DETAIL PESANAN
  // ==============================

  const invoiceOrderItems: InvoiceOrder[] = useMemo(() => {
    return ((detail?.items ?? []) as ReservasiItem[]).map((item) => ({
      id: item.id,
      productId: item.product_id ?? 0,
      product: item.product_name ?? "",
      description: item.product_description ?? "",
      quantity: Number(item.quantity) || 0,
      compliment: Number(item.bonus_quantity) || 0,
      unitPrice: Number(item.unit_price) || 0,
      discountPrice: Number(item.discount_amount) || 0,
      subtotal: Number(item.subtotal) || 0,
      isTicket: Boolean(item.is_ticket),
    }));
  }, [detail?.items]);

  // ==============================
  // EVENT ORDER
  // ==============================

  const eventOrders = useMemo(
    () =>
      [...(detail?.event_orders ?? [])].sort(
        (first, second) =>
          Number(second.department_id === departmentId) -
          Number(first.department_id === departmentId),
      ),
    [detail?.event_orders, departmentId],
  );

  const irOrders = eventOrders.filter(
    (item) => item.department_id === IR_DEPARTMENT_ID,
  );
  const firstIrOrder = irOrders[0];
  const irItems = useIrOrderItems(
    detail?.items,
    eventOrders,
    isSavedIrMerchandiseOrder,
  );
  const canEditEventOrder = (eventOrder: ReservasiDetailEO) =>
    departmentId === IR_DEPARTMENT_ID &&
    eventOrder.department_id === IR_DEPARTMENT_ID &&
    !isSavedIrMerchandiseOrder(eventOrder);
  const editableIrOrders = irOrders.filter(canEditEventOrder);
  const [editingEventOrder] = editingIrOrders;

  // ==============================
  // PAYMENT SUMMARY
  // ==============================

  const totalAmount = Number(
    detail?.invoice?.total_amount ?? detail?.total_amount ?? 0,
  );

  const paidAmount = Number(
    detail?.invoice?.paid_amount ?? detail?.paid_amount ?? 0,
  );

  const remainingAmount = Math.max(
    Number(
      detail?.invoice?.remaining_amount ??
        (totalAmount - paidAmount).toFixed(2),
    ),
    0,
  );
  const paymentItems = detail?.invoice?.payments ?? detail?.payments ?? [];

  async function refreshSettlementDetail(reservationId: number) {
    settlementRefreshController.current?.abort();
    const controller = new AbortController();
    settlementRefreshController.current = controller;
    setSettlementRefresh({ reservationId, loading: true });

    try {
      await refreshDetail(controller.signal);
      if (!controller.signal.aborted) setSettlementRefresh(null);
    } catch {
      if (!controller.signal.aborted) {
        setSettlementRefresh({ reservationId, loading: false });
        toast.add({
          title: "Detail pembayaran belum berhasil dimuat ulang.",
          type: "warning",
        });
      }
    } finally {
      if (
        controller.signal.aborted &&
        settlementRefreshController.current === controller
      ) {
        setSettlementRefresh(null);
      }
    }
  }

  // ==============================
  // TICKET HANDLERS
  // ==============================

  const handlePrintTicket = () => {
    if (!canPrintTicket || !showPrintTicket) return;
    setOpenPrintTicket(true);
  };

  const downloadDisabled = downloadingPdf || salesOrderId === null;

  // ==============================
  // ACTIONS
  // ==============================

  const isReservationTab = activeTab === "reservasi";
  const actions: DetailAction[] = [];

  if (isReservationTab && isSalesDepartment) {
    actions.push({
      id: "back-to-draft",
      label:
        processingApproval === "back-to-draft"
          ? "Memproses..."
          : "Back to Draft",
      icon: <FaUndo size={15} />,
      variant: "warning",
      mobileColor: "bg-amber-500",
      position: "left",
      disabled: processingApproval !== null,
      onClick: () => setOpenBackToDraft(true),
    });
  }

  if (isReservationTab && canCreateReservasi && detail?.status === "draft") {
    actions.push({
      id: "submit",
      label: processingApproval === "submit" ? "Memproses..." : "Submit",
      icon: <Save size={15} />,
      variant: "blue",
      mobileColor: "bg-blue-600",
      position: canApprove ? "left" : "right",
      disabled: processingApproval !== null,
      onClick: () => void handleApprovalAction("submit"),
    });
  }

  if (isReservationTab && canAccept) {
    actions.push({
      id: "accept",
      label: processingApproval === "accept" ? "Memproses..." : "Accept",
      icon: <FaCheckCircle size={15} />,
      variant: "accept",
      mobileColor: "bg-teal-600",
      position: canApprove ? "left" : "right",
      disabled: processingApproval !== null,
      onClick: () => void handleApprovalAction("accept"),
    });
  }

  if (isReservationTab && canDownloadReservasi)
    actions.push({
      id: "download",
      label: downloadingPdf ? "Mengunduh..." : "Download",
      icon: <FaDownload size={15} />,
      variant: "blue",
      mobileColor: "bg-blue-600",
      position: "left",
      disabled: downloadDisabled,
      onClick: handleDownloadPdf,
    });

  if (isReservationTab && canApprove) {
    // The mobile footer shows the first four actions, from left to right.
    actions.splice(
      2,
      0,
      {
        id: "reject",
        label: processingApproval === "reject" ? "Memproses..." : "Reject",
        icon: <FaTimes size={15} />,
        variant: "destructive",
        mobileColor: "bg-red-500",
        position: "right",
        disabled: processingApproval !== null,
        onClick: () => void handleApprovalAction("reject"),
      },
      {
        id: "approve",
        label: processingApproval === "approve" ? "Memproses..." : "Approve",
        icon: <Signature size={15} aria-hidden="true" />,
        variant: "success",
        mobileColor: "bg-emerald-600",
        position: "right",
        disabled: processingApproval !== null,
        onClick: () => void handleApprovalAction("approve"),
      },
    );
  }

  const downloadHiddenInMobileFooter =
    actions.findIndex((action) => action.id === "download") >= 4;

  // ==============================
  // LOADING
  // ==============================

  if (loading) {
    return (
      <DetailPageLayout
        icon={FaFileInvoice}
        title="Detail Reservasi"
        subtitle="Memuat informasi reservasi..."
        onClose={() => navigate("/reservation")}
      >
        <div className="flex min-h-[250px] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-primer-60 border-t-transparent" />

            <p className="text-sm text-muted-foreground">
              Memuat data reservasi...
            </p>
          </div>
        </div>
      </DetailPageLayout>
    );
  }

  // ==============================
  // ERROR / DATA NOT FOUND
  // ==============================

  if (!detail) {
    return (
      <DetailPageLayout
        icon={FaFileInvoice}
        title="Detail Reservasi"
        subtitle="Informasi detail reservasi"
        onClose={() => navigate("/reservation")}
        footer={actions.length > 0 && <DetailActionFooter actions={actions} />}
      ></DetailPageLayout>
    );
  }

  const arrivalType = String(detail.arrival_type ?? "").trim();
  const arrivalTypeKey = arrivalType.toLowerCase();
  const arrivalTypeBadge = arrivalTypeBadges.get(arrivalTypeKey);
  const statusLabel = detail.status_label?.trim() || detail.status?.trim();
  const hasArrivalInfo = Boolean(
    hasValue(detail.arrival_date) ||
    arrivalType ||
    hasValue(detail.arrival_time) ||
    statusLabel,
  );
  const canAddTickets =
    canViewAddTicket &&
    Number(detail.id) === Number(id) &&
    detail.status?.trim().toLowerCase() === "done";
  const showTabs = canViewTicket || canAddTickets;
  const reservationId = Number(detail.id);
  const settlementInvoiceId = Number(detail.invoice?.id ?? detail.invoice_id);
  const canSettleInvoice =
    canCreateSettlement &&
    eligibleReservasi &&
    reservationId === Number(id) &&
    Number.isSafeInteger(settlementInvoiceId) &&
    settlementInvoiceId > 0 &&
    Number.isFinite(remainingAmount);
  const paymentRefresh =
    settlementRefresh?.reservationId === reservationId
      ? settlementRefresh
      : null;

  if (!canAddTickets && additionTabVisited) {
    setAdditionTabVisited(false);
  }
  if (!canViewTicket && ticketTabVisited) {
    setTicketTabVisited(false);
  }
  if (
    (activeTab === "tiket" && !canViewTicket) ||
    (activeTab === "add-tiket" && !canAddTickets)
  ) {
    setActiveTab("reservasi");
  }

  return (
    <>
      <Tabs.Root
        value={activeTab}
        onValueChange={(value) => {
          if (
            value !== "reservasi" &&
            value !== "tiket" &&
            value !== "add-tiket"
          )
            return;
          if (value === "tiket" && !canViewTicket) return;
          if (value === "add-tiket" && !canAddTickets) return;
          setActiveTab(value);
          if (value === "tiket") setTicketTabVisited(true);
          if (value === "add-tiket") setAdditionTabVisited(true);
        }}
      >
        <DetailPageLayout
          icon={FaFileInvoice}
          title="Detail Reservasi"
          subtitle={detail.sales_order_number || "Informasi detail reservasi"}
          onClose={() => navigate("/reservation")}
          footer={
            actions.length > 0 && <DetailActionFooter actions={actions} />
          }
          scrollContent={activeTab !== "tiket"}
          headerNavigation={
            (showTabs || downloadHiddenInMobileFooter) && (
              <>
                {showTabs && (
                  <Tabs.List
                    aria-label="Detail Reservasi"
                    className={`mb-2 grid w-full gap-1 rounded-2xl border border-slate-200 bg-slate-100 p-1 sm:flex sm:w-fit dark:border-slate-700 dark:bg-slate-800 ${canViewTicket && canAddTickets ? "grid-cols-[1fr_1fr_1.45fr]" : "grid-cols-2"}`}
                  >
                    <Tabs.Tab value="reservasi" className={detailTabClassName}>
                      <ClipboardList
                        size={20}
                        className="shrink-0"
                        aria-hidden="true"
                      />
                      Reservasi
                    </Tabs.Tab>
                    {canViewTicket && (
                      <Tabs.Tab value="tiket" className={detailTabClassName}>
                        <Ticket
                          size={20}
                          className="shrink-0"
                          aria-hidden="true"
                        />
                        Daftar Tiket
                      </Tabs.Tab>
                    )}
                    {canAddTickets && (
                      <Tabs.Tab
                        value="add-tiket"
                        className={detailTabClassName}
                      >
                        <TicketPlus
                          size={20}
                          className="shrink-0"
                          aria-hidden="true"
                        />
                        Tambah Tiket
                      </Tabs.Tab>
                    )}
                  </Tabs.List>
                )}
                {downloadHiddenInMobileFooter && (
                  <div className="mb-2 flex justify-end md:hidden">
                    <Button
                      variant="blue"
                      size="sm"
                      disabled={downloadDisabled}
                      onClick={() => void handleDownloadPdf()}
                    >
                      <FaDownload size={15} />
                      {downloadingPdf ? "Mengunduh..." : "Download PDF"}
                    </Button>
                  </div>
                )}
              </>
            )
          }
        >
          <Tabs.Panel
            value="reservasi"
            role={showTabs ? "tabpanel" : "region"}
            aria-label={showTabs ? undefined : "Detail Reservasi"}
            tabIndex={showTabs ? 0 : -1}
            className="space-y-6"
          >
            {/* INFORMASI RESERVASI */}

            <DetailSection
              icon={CalendarDays}
              title="Informasi Reservasi"
              variant="blue"
              action={
                <Button
                  onClick={() => setOpenActivity(true)}
                  variant="amberBorder"
                  size="lg"
                  className="bg-white/90 shadow-sm backdrop-blur transition-all hover:-translate-y-0.5 hover:shadow-md"
                >
                  <MdWorkHistory size={16} />
                  Log Aktivitas
                </Button>
              }
            >
              <ReservasiInvoiceInfo
                invoice={{
                  ...detail,
                  invoice_date:
                    detail.invoice?.invoice_date || detail.invoice_date,
                }}
                columns={3}
                aside={
                  hasArrivalInfo && (
                    <div className="flex flex-col gap-5 border-t border-slate-200 pt-5 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0 dark:border-slate-700">
                      <ReservasiInfoItem
                        label="Tanggal Kedatangan"
                        value={
                          hasValue(detail.arrival_date)
                            ? formatDate(detail.arrival_date)
                            : null
                        }
                      />
                      {arrivalType && (
                        <ReservasiInfoItem
                          label="Tipe Kedatangan"
                          value={
                            <Badge
                              variant={arrivalTypeBadge?.variant ?? "secondary"}
                              className="gap-1.5 font-semibold"
                            >
                              {arrivalTypeKey === "early" && (
                                <TriangleAlertIcon
                                  className="size-3.5 shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              {arrivalTypeBadge?.label ?? arrivalType}
                            </Badge>
                          }
                        />
                      )}
                      <ReservasiInfoItem
                        label="Jam Kedatangan"
                        value={
                          hasValue(detail.arrival_time)
                            ? formatTime(detail.arrival_time)
                            : null
                        }
                      />
                      {statusLabel && (
                        <ReservasiInfoItem
                          label="Status Reservasi"
                          value={
                            <ReservasiStatusBadge
                              status={detail.status}
                              label={statusLabel}
                              className="font-semibold"
                            />
                          }
                        />
                      )}
                    </div>
                  )
                }
              >
                <ReservasiInfoItem
                  label="Access Tour Leader"
                  value={detail.access_tour_leader}
                />
              </ReservasiInvoiceInfo>
            </DetailSection>

            {/* DETAIL PESANAN */}

            <DetailSection
              icon={ClipboardList}
              title="Detail Pesanan"
              variant="orange"
            >
              <div className="p-5">
                {invoiceOrderItems.length > 0 ? (
                  <DetailOrderTable
                    data={invoiceOrderItems}
                    hideActions
                    showFinancialColumns={eligibleReservasi}
                  />
                ) : (
                  <div className="rounded-lg border border-dashed p-8 text-center">
                    <ClipboardList
                      size={30}
                      className="mx-auto mb-2 text-muted-foreground"
                    />

                    <p className="text-sm text-muted-foreground">
                      Belum ada detail pesanan.
                    </p>
                  </div>
                )}
              </div>
            </DetailSection>

            {/* INFORMASI PEMBAYARAN */}

            {eligibleReservasi && (
              <DetailSection
                icon={HandCoins}
                title="Informasi Pembayaran"
                variant="blue"
                action={
                  canSettleInvoice &&
                  (remainingAmount > 0 || paymentRefresh) && (
                    <Button
                      type="button"
                      variant="primer"
                      disabled={paymentRefresh?.loading}
                      onClick={() => {
                        if (paymentRefresh)
                          void refreshSettlementDetail(reservationId);
                        else setSettlementReservationId(reservationId);
                      }}
                    >
                      {paymentRefresh ? (
                        <RefreshCw aria-hidden="true" />
                      ) : (
                        <HandCoins aria-hidden="true" />
                      )}
                      {paymentRefresh ? "Muat Ulang Pembayaran" : "Pelunasan"}
                    </Button>
                  )
                }
              >
                <div className="p-5">
                  <PaymentInformation
                    totalAmount={totalAmount}
                    paidAmount={paidAmount}
                    remainingAmount={remainingAmount}
                  />
                </div>

                <div className="p-5">
                  <DetailPaymentTable
                    data={mapInvoicePayments(paymentItems)}
                    hideActions
                  />
                </div>
              </DetailSection>
            )}

            <SROHistoryApproval
              approvals={(detail.approvals ?? []).map((approval) => ({
                action:
                  approvalActionLabels[approval.action.replaceAll("-", "_")] ??
                  approval.action,
                name: approval.employee_name ?? "-",
                grade:
                  approval.grade ??
                  approval.position ??
                  approval.department ??
                  "-",
              }))}
            />

            {/* EVENT ORDER */}

            <DetailSection
              icon={Building2Icon}
              title="Event Order"
              variant="orange"
              action={
                <Button
                  type="button"
                  variant="primer"
                  size="lg"
                  disabled={salesOrderId === null || savingEventOrder}
                  onClick={() => {
                    setSearchDepartemen("");
                    setAddingEventOrderFor(salesOrderId);
                  }}
                >
                  <FaPlus size={16} />
                  Tambah Departemen
                </Button>
              }
            >
              <div className="space-y-4 p-5">
                {eventOrders
                  .filter(
                    (item) =>
                      item.department_id !== IR_DEPARTMENT_ID ||
                      item === firstIrOrder,
                  )
                  .map((item) => (
                    <EventOrderContent
                      key={item.id}
                      item={item}
                      irItems={irItems}
                      irOrders={item === firstIrOrder ? irOrders : undefined}
                      // isMerchandise={isSavedIrMerchandiseOrder}
                      onEdit={
                        // item === firstIrOrder && editableIrOrders.length
                        //   ? () => setEditingIrOrders(editableIrOrders)
                        //   : undefined
                        isSalesDepartment ||
                        (departmentId === IR_DEPARTMENT_ID && item.department_id === IR_DEPARTMENT_ID)
                          ? () => setEditingIrOrders(
                              item === firstIrOrder && editableIrOrders.length > 0
                                ? editableIrOrders
                                : [item],
                            )
                          : undefined
                      }
                    />
                  ))}
              </div>
            </DetailSection>
          </Tabs.Panel>

          {canViewTicket && (
            <Tabs.Panel value="tiket" keepMounted className="h-full min-h-0">
              {ticketTabVisited && (
                <DaftarTiket
                  key={`${detail.id}-${ticketListVersion}`}
                  salesOrderId={Number(detail.id)}
                  salesOrderNumber={detail.sales_order_number}
                  arrivalDate={detail.arrival_date}
                  ticketCreatedCount={ticketCreatedCount}
                  remainingCreateCount={remainingCreateCount}
                  ticketPrintedCount={ticketPrintedCount}
                  onSuccess={refreshTickets}
                  renderActions={(disabled) => (
                    <>
                      {canCreateTicket && showCreateTicket && (
                        <Button
                          type="button"
                          variant="success"
                          size="lg"
                          className="gap-2"
                          disabled={disabled}
                          onClick={() => setOpenCreateTicket(true)}
                        >
                          <Ticket size={16} />
                          Buat Tiket
                        </Button>
                      )}
                      {canPrintTicket && showPrintTicket && (
                        <Button
                          type="button"
                          size="lg"
                          className="gap-2 max-sm:size-10 max-sm:px-0"
                          aria-label="Cetak Tiket"
                          title="Cetak Tiket"
                          disabled={disabled}
                          variant={"blue"}
                          onClick={handlePrintTicket}
                        >
                          <Printer size={16} aria-hidden="true" />
                          <span className="hidden sm:inline">Cetak Tiket</span>
                        </Button>
                      )}
                    </>
                  )}
                />
              )}
            </Tabs.Panel>
          )}

          {canAddTickets && (
            <Tabs.Panel value="add-tiket" keepMounted>
              {additionTabVisited && (
                <TambahTiketOts
                  key={detail.id}
                  salesOrderId={Number(detail.id)}
                  items={detail.items}
                  transactions={detail.ticket_additions}
                  ticketAdditionTotal={detail.ticket_addition_total}
                  showPrice={eligibleReservasi}
                  onSuccess={refreshCreatedTickets}
                />
              )}
            </Tabs.Panel>
          )}
        </DetailPageLayout>
      </Tabs.Root>

      {canSettleInvoice && settlementReservationId === reservationId && (
        <PelunasanReservasiModal
          key={settlementInvoiceId}
          invoiceId={settlementInvoiceId}
          remainingAmount={remainingAmount}
          onClose={() => setSettlementReservationId(null)}
          onSaved={async () => {
            await refreshSettlementDetail(reservationId);
            setSettlementReservationId((current) =>
              current === reservationId ? null : current,
            );
          }}
        />
      )}

      {showAddEventOrder && (
        <CreateEventOrderModal
          open
          submitting={savingEventOrder}
          departemenOptions={{
            items: departemen,
            search: searchDepartemen,
            onSearchChange: setSearchDepartemen,
            loading: loadingDepartemen,
            error: departemenError,
          }}
          invoiceItems={detail.items}
          onClose={() => setAddingEventOrderFor((current) =>
            current === salesOrderId ? null : current,
          )}
          onSubmit={async (payload) => {
            const controller = new AbortController();
            eventOrderRefreshController.current = controller;
            setSavingEventOrder(true);
            try {
              await createReservasiEventOrder(salesOrderId, payload);
              try {
                if (!controller.signal.aborted) await refreshDetail(controller.signal);
              } catch {
                if (controller.signal.aborted) return;
                toast.add({
                  title: "Event Order tersimpan, tetapi detail gagal dimuat ulang.",
                  type: "warning",
                });
              }
            } finally {
              setSavingEventOrder(false);
            }
          }}
        />
      )}

      {editingEventOrder &&
        Number(editingEventOrder.sales_order_id) === reservationId &&
        // canEditEventOrder(editingEventOrder) &&
        (
          <CreateEventOrderModal
            open
            key={editingEventOrder.id}
            initialData={editingEventOrder}
            submitting={savingEventOrder}
            showSavedAttachments
            departemenOptions={{ items: [], search: "", onSearchChange: () => {}, loading: false, error: null }}
            invoiceItems={detail.items}
            irItems={irItems}
            irPackageDrafts={editingEventOrder.serving_locations?.length ? editingIrOrders.map((order, orderIndex) => ({ order, orderIndex, selected: order.id === editingEventOrder.id })) : undefined}
            onClose={() => setEditingIrOrders([])}
            onSubmit={async ({ packageRequests, ...payload }, files, servingUpdates) => {
              const controller = new AbortController();
              eventOrderRefreshController.current = controller;
              setSavingEventOrder(true);
              let saved = false;
              try {
                const locationEdits = [
                  { order: editingEventOrder, form: payload },
                  ...(servingUpdates ?? []).flatMap(({ orderIndex, serving_locations }) => {
                    const order = editingIrOrders[orderIndex];
                    return order && serving_locations ? [{
                      order,
                      form: { ...order, serving_locations },
                    }] : [];
                  }),
                ];
                const locationUpdates = [];
                for (const { order, form } of locationEdits) {
                  if (order.department_id !== IR_DEPARTMENT_ID || isSavedIrMerchandiseOrder(order)) continue;

                  const original = order.serving_locations?.length
                    ? order.serving_locations
                    : [{
                        location_id: order.location_id ?? order.location?.id ?? null,
                        location_detail: order.location_detail,
                      }];
                  const requested = form.serving_locations?.length ? form.serving_locations : [form];
                  const legacyServingTypeChanged = !order.serving_locations?.length &&
                    (form.serving_type ?? "").trim().toLowerCase() !==
                      (order.serving_type ?? "").trim().toLowerCase();
                  const changed = legacyServingTypeChanged || original.some((location, index) => {
                    const next = requested[index];
                    return next && (next.location_id !== location.location_id ||
                      (next.location_detail ?? "").trim() !== (location.location_detail ?? "").trim() ||
                      ("serving_type_id" in location && "serving_type_id" in next &&
                        next.serving_type_id !== location.serving_type_id));
                  });
                  if (!changed) continue;
                  if (!canEditEventOrder(order)) {
                    throw new Error("Hanya departemen IR yang dapat mengubah lokasi penyajian Event Order IR.");
                  }

                  const servingTypes = !order.serving_locations?.length && (form.serving_type || order.serving_type)
                    ? await getFoodServingTypes(controller.signal)
                    : [];
                  locationUpdates.push({
                    id: order.id,
                    payload: getServingLocationPayload(form, order, servingTypes),
                  });
                }

                if (controller.signal.aborted) return;
                saved = await updateSavedReservasiEventOrder(editingEventOrder, {
                  ...payload,
                  attachments: files,
                  description: packageRequests?.length
                    ? [payload.description, formatIrPackageRequests(packageRequests)].filter(Boolean).join("\n\n")
                    : payload.department_id === "DP013"
                      ? formatEventOrderDescription(payload.description, payload.refund_description)
                      : payload.description,
                });

                for (const update of locationUpdates) {
                  if (controller.signal.aborted) break;
                  await updateEventOrderServingLocation(update.id, update.payload);
                  saved = true;
                }
              } finally {
                if (saved && !controller.signal.aborted) {
                  try {
                    await refreshDetail(controller.signal);
                  } catch {
                    if (!controller.signal.aborted) {
                      toast.add({
                        title: "Event Order tersimpan, tetapi detail gagal dimuat ulang.",
                        type: "warning",
                      });
                    }
                  }
                }
                setSavingEventOrder(false);
              }
            }}
          />
        )}

      {openBackToDraft && canBackToDraft && (
        <BackToDraftReservasiModal
          key={detail.id}
          salesOrderNumber={detail.sales_order_number}
          submitting={processingApproval === "back-to-draft"}
          onClose={() => setOpenBackToDraft(false)}
          onSubmit={(notes) => handleApprovalAction("back-to-draft", notes)}
        />
      )}

      {/* ACTIVITY SHEET */}
      <ActivitySheet
        open={openActivity}
        onOpenChange={setOpenActivity}
        data={activityLogs}
      />

      {/* MODAL BUAT TIKET */}

      {canCreateTicket && openCreateTicket && (
        <CreateTicketModal
          onClose={() => setOpenCreateTicket(false)}
          salesOrderId={Number(detail.id)}
          createdTicketCount={ticketCreatedCount}
          totalTicketCount={totalTicketCount}
          remainingTickets={remainingCreateCount}
          onSuccess={refreshCreatedTickets}
        />
      )}

      {/* MODAL CETAK TIKET */}

      {canPrintTicket && (
        <CetakTiketModal
          open={openPrintTicket}
          onClose={() => setOpenPrintTicket(false)}
          salesOrderId={Number(detail.id)}
          ticket_created_count={ticketCreatedCount}
          ticket_printed_count={ticketPrintedCount}
          onSuccess={refreshTickets}
        />
      )}
    </>
  );
};

export default DetailReservasi;
