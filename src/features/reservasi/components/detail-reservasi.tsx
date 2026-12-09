import { useIrOrderItems } from "../hooks/use-ir-order-items";
import { IR_DEPARTMENT_ID } from "../utils/ir-serving-locations";
import { useCallback, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { ReactNode } from "react";
import { Tabs } from "@base-ui/react/tabs";

import {
    FaCheckCircle,
    FaDownload,
    FaFileInvoice,
    FaTimes,
    FaUndo,
} from "react-icons/fa";
import { MdWorkHistory } from "react-icons/md";
import { FaCheck } from "react-icons/fa6";

import {
    AlertTriangle,
    Building2Icon,
    CalendarDays,
    ClipboardList,
    HandCoins,
    Printer,
    Send,
    Ticket,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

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
import useReservasiApproval from "../hooks/use-reservasi-approval";
import { updateEventOrderServingLocation } from "../service/reservasi-service";
import type { TicketStatusSummary } from "../service/tiket-service";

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

import CreateEventOrderModal from "./create-event-order";
import ActivitySheet from "@/components/activity/activity-sheet";
import EventOrderContent from "./event-order-content";
import CreateTicketModal from "./buat-tiket";
import CetakTiketModal from "./cetak-tiket";
import DaftarTiket from "./daftar-tiket";
import BackToDraftReservasiModal from "./back-to-draft-reservasi";


const approvalActionLabels: Record<string, string> = {
    submit: "Dibuat oleh,",
    approve: "Disetujui oleh,",
    reject: "Ditolak oleh,",
    accept: "Diterima oleh,",
    back_to_draft: "Dikembalikan ke Draft oleh,",
};

const detailTabClassName =
    "inline-flex min-h-9 items-center justify-start border-b-2 border-transparent px-4 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary data-active:border-primary data-active:text-primary";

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
// INFO ITEM
// ==============================

const InfoItem = ({
    label,
    value,
}: {
    label: string;
    value: ReactNode;
}) => {
    if (
        value === null ||
        value === undefined ||
        (typeof value === "string" && value.trim() === "")
    ) {
        return null;
    }

    return (
        <div className="min-w-0 space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {label}
            </p>

            <div className="wrap-break-word text-sm font-semibold leading-relaxed text-slate-700 dark:text-slate-200">
                {value}
            </div>
        </div>
    );
};

// ==============================
// MAIN COMPONENT
// ==============================

const DetailReservasi = () => {
    const navigate = useNavigate();
    const { id } = useParams<{ id: string }>();

    const {
        detail,
        setDetail,
        loading,
        refreshDetail,
    } = useDetailReservasi(id);

    const departmentId = localStorage.getItem("idDepartemen");
    const [openBackToDraft, setOpenBackToDraft] = useState(false);
    const {
        canSubmit,
        canApprove,
        canAccept,
        canBackToDraft,
        processingApproval,
        handleApprovalAction,
    } = useReservasiApproval({
        salesOrderId: detail && !loading && Number(id) === Number(detail.id)
            ? Number(detail.id)
            : null,
        salesOrderNumber: detail?.sales_order_number,
        status: detail?.status,
        allowBackToDraft: departmentId === "DP013" || departmentId === "DP008",
        onSuccess: refreshDetail,
    });

    const [openActivity, setOpenActivity] = useState(false);

    // Modal tiket
    const [openCreateTicket, setOpenCreateTicket] =
        useState(false);

    const [openPrintTicket, setOpenPrintTicket] =
        useState(false);

    const [ticketTabVisited, setTicketTabVisited] = useState(false);
    const [activeTab, setActiveTab] = useState<"reservasi" | "tiket">("reservasi");
    const [ticketListVersion, setTicketListVersion] = useState(0);

    const refreshTickets = useCallback(async (summary?: TicketStatusSummary) => {
        if (summary) {
            setDetail((current) => current && Number(current.id) === Number(id)
                ? {
                    ...current,
                    ticket_created_count: summary.ticket_created_count,
                    ticket_printed_count: summary.ticket_printed_count,
                    ticket_used_count: summary.ticket_used_count,
                }
                : current);
        } else {
            await refreshDetail();
        }
        setTicketListVersion((version) => version + 1);
    }, [id, refreshDetail, setDetail]);

    // Modal Event Order
    const [editingEventOrderId, setEditingEventOrderId] = useState<number | null>(null);

    // ==============================
    // DEPARTEMEN
    // ==============================

    const subDepartmentId = localStorage.getItem("id_sub_dept");

    const eligibleReservasi = isEligibleReservasi(
        departmentId,
        subDepartmentId,
    );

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

    const orderedTicketQuantity = useMemo(() => {
        const items = detail?.items ?? [];
        const ticketItems = items.some((item) => item.is_ticket != null)
            ? items.filter((item) => item.is_ticket === true)
            : items;
        return ticketItems.reduce(
            (total, item) => total + (Number(item.quantity) || 0),
            0,
        );
    }, [detail?.items]);

    // ==============================
    // EVENT ORDER
    // ==============================

    const eventOrders = useMemo(
        () => [...(detail?.event_orders ?? [])].sort((first, second) =>
            Number(second.department_id === departmentId) - Number(first.department_id === departmentId),
        ),
        [detail?.event_orders, departmentId],
    );

    const canEditEventOrder = (eventOrder: ReservasiDetailEO) =>
        departmentId === IR_DEPARTMENT_ID && eventOrder.department_id === IR_DEPARTMENT_ID &&
        !eventOrder.serving_locations?.length;
    const irOrders = eventOrders.filter((item) => item.department_id === IR_DEPARTMENT_ID);
    const firstIrOrder = irOrders[0];
    const editIrOrder = irOrders.find(canEditEventOrder);
    const irItems = useIrOrderItems(detail?.items, irOrders.length > 0);

    const editingEventOrder = eventOrders.find((eventOrder) => eventOrder.id === editingEventOrderId);

    const handleSubmitServingLocation = async (
        locationId: number | null,
        locationDetail: string | null,
    ) => {
        if (!editingEventOrder || !canEditEventOrder(editingEventOrder)) {
            throw new Error("Hanya departemen IR yang dapat mengubah lokasi penyajian Event Order IR.");
        }

        const updated = await updateEventOrderServingLocation(editingEventOrder.id, {
            location_id: locationId,
            location_detail: locationDetail,
        });

        setDetail((current) => {
            if (!current || current.id !== detail?.id) return current;

            return {
                ...current,
                event_orders: current.event_orders.map((eventOrder) =>
                    eventOrder.id === editingEventOrder.id ? {
                        ...eventOrder,
                        location_id: updated.location_id,
                        location_detail: updated.location_detail,
                        location: updated.location,
                        serving_location: updated.location?.name ?? null,
                    } : eventOrder,
                ),
            };
        });
    };

    // ==============================
    // PAYMENT SUMMARY
    // ==============================

    const totalAmount = Number(
        detail?.invoice?.total_amount ?? detail?.total_amount ?? 0,
    );

    const paidAmount = Number(
        detail?.invoice?.paid_amount ?? detail?.paid_amount ?? 0,
    );

    const remainingAmount = Math.max(totalAmount - paidAmount, 0);

    const paymentItems = detail?.invoice?.payments ?? [];

    // ==============================
    // TICKET SUMMARY
    // ==============================

    const apiTotalTicketCount = Number(
        detail?.total_ticket_count ?? 0,
    );

    // Asumsi: count 0/null dari API berarti kuota belum tersedia.
    // Gunakan quantity pesanan agar Buat Tiket tetap muncul sebelum generate.
    const totalTicketCount =
        apiTotalTicketCount === 0
            ? orderedTicketQuantity
            : apiTotalTicketCount;

    const ticketCreatedCount = Number(
        detail?.ticket_created_count ?? 0,
    );

    const ticketPrintedCount = Number(
        detail?.ticket_printed_count ?? 0,
    );

    const ticketUsedCount = Number(
        detail?.ticket_used_count ?? 0,
    );

    const remainingCreateCount = Math.max(
        totalTicketCount - ticketCreatedCount,
        0,
    );

    const remainingPrintCount = Math.max(
        ticketCreatedCount - ticketPrintedCount,
        0,
    );

    const showCreateTicket = remainingCreateCount > 0;

    const showPrintTicket = remainingPrintCount > 0;

    // ==============================
    // TICKET HANDLERS
    // ==============================

    const handlePrintTicket = () => {
        if (!showPrintTicket) return;
        setOpenPrintTicket(true);
    };

    // ==============================
    // ACTIONS
    // ==============================

    const actions: DetailAction[] = [];

    if (canSubmit) {
        actions.push({
            id: "submit",
            label: processingApproval === "submit" ? "Memproses..." : "Submit",
            icon: <Send size={15} />,
            variant: "blue",
            mobileColor: "bg-blue-600",
            disabled: processingApproval !== null,
            onClick: () => void handleApprovalAction("submit"),
        });
    }

    if (canApprove) {
        actions.push(
            {
                id: "approve",
                label: processingApproval === "approve" ? "Memproses..." : "Approve",
                icon: <FaCheck size={15} />,
                variant: "success",
                mobileColor: "bg-emerald-600",
                disabled: processingApproval !== null,
                onClick: () => void handleApprovalAction("approve"),
            },
            {
                id: "reject",
                label: processingApproval === "reject" ? "Memproses..." : "Reject",
                icon: <FaTimes size={15} />,
                variant: "destructive",
                mobileColor: "bg-red-600",
                disabled: processingApproval !== null,
                onClick: () => void handleApprovalAction("reject"),
            },
        );
    }

    if (canAccept) {
        actions.push({
            id: "accept",
            label: processingApproval === "accept" ? "Memproses..." : "Accept",
            icon: <FaCheckCircle size={15} />,
            variant: "accept",
            mobileColor: "bg-teal-600",
            position: "right",
            disabled: processingApproval !== null,
            onClick: () => void handleApprovalAction("accept"),
        });
    }

    if (canBackToDraft) {
        actions.push({
            id: "back-to-draft",
            label: processingApproval === "back-to-draft" ? "Memproses..." : "Back to Draft",
            icon: <FaUndo size={15} />,
            variant: "back",
            mobileColor: "bg-gray-500",
            position: "right",
            disabled: processingApproval !== null,
            onClick: () => setOpenBackToDraft(true),
        });
    }

    actions.push({
        id: "download",
        label: "Download",
        icon: <FaDownload size={15} />,
        variant: "blue",
        mobileColor: "bg-blue-600",
        position: "left",
        onClick: () => {
            // TODO: Download
        },
    });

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
                footer={<DetailActionFooter actions={actions} />}
            >
                <div className="rounded-lg border border-red-200 bg-red-50 p-5 text-center">
                    <p className="text-sm font-medium text-red-600">
                        Data reservasi tidak tersedia.
                    </p>
                </div>
            </DetailPageLayout>
        );
    }

    // ==============================
    // RENDER
    // ==============================

    return (
        <>
            <Tabs.Root
                value={activeTab}
                onValueChange={(value) => {
                    if (value !== "reservasi" && value !== "tiket") return;
                    setActiveTab(value);
                    if (value === "tiket") setTicketTabVisited(true);
                }}
            >
                <DetailPageLayout
                    icon={FaFileInvoice}
                    title="Detail Reservasi"
                    subtitle={
                        detail.sales_order_number ||
                        "Informasi detail reservasi"
                    }
                    onClose={() => navigate("/reservation")}
                    footer={<DetailActionFooter actions={actions} floatingOnShortScreen={activeTab === "tiket"} />}
                    scrollContent={activeTab !== "tiket"}
                    headerNavigation={
                        <Tabs.List aria-label="Detail Reservasi" className="flex justify-start gap-2">
                            <Tabs.Tab value="reservasi" className={detailTabClassName}>
                                Reservasi
                            </Tabs.Tab>
                            <Tabs.Tab value="tiket" className={detailTabClassName}>
                                Tiket
                            </Tabs.Tab>
                        </Tabs.List>
                    }
                >
                    <Tabs.Panel value="reservasi" className="space-y-6">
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
                            <div className="grid grid-cols-1 gap-x-6 gap-y-5 p-5 sm:grid-cols-2 lg:grid-cols-4">
                                <div className="grid grid-cols-1 gap-x-6 gap-y-5 sm:col-span-2 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-3">
                                    {hasValue(detail.sales_order_number) && (
                                        <InfoItem
                                            label="Nomor Sales Order"
                                            value={detail.sales_order_number}
                                        />
                                    )}

                                    {hasValue(detail.invoice_number) && (
                                        <InfoItem
                                            label="Nomor Invoice"
                                            value={detail.invoice_number}
                                        />
                                    )}

                                    {hasValue(detail.booking_type) && (
                                        <InfoItem
                                            label="Jenis Pemesanan"
                                            value={detail.booking_type}
                                        />
                                    )}

                                    {hasValue(detail.customer_name) && (
                                        <InfoItem
                                            label="Nama Pelanggan"
                                            value={detail.customer_name}
                                        />
                                    )}

                                    {hasValue(detail.customer_address) && (
                                        <InfoItem
                                            label="Alamat Pelanggan"
                                            value={detail.customer_address}
                                        />
                                    )}

                                    {hasValue(detail.customer_city) && (
                                        <InfoItem
                                            label="Kota Pelanggan"
                                            value={detail.customer_city}
                                        />
                                    )}

                                    {hasValue(detail.customer_province) && (
                                        <InfoItem
                                            label="Provinsi Pelanggan"
                                            value={detail.customer_province}
                                        />
                                    )}

                                    {hasValue(detail.customer_phone) && (
                                        <InfoItem
                                            label="Nomor Telepon Pelanggan"
                                            value={detail.customer_phone}
                                        />
                                    )}

                                    {hasValue(detail.customer_contact_person) && (
                                        <InfoItem
                                            label="PIC Pelanggan"
                                            value={detail.customer_contact_person}
                                        />
                                    )}

                                    {hasValue(detail.partner_name) && (
                                        <InfoItem
                                            label="Nama Group"
                                            value={detail.partner_name}
                                        />
                                    )}

                                    {hasValue(detail.partner_association_name) && (
                                        <InfoItem
                                            label="Asosiasi"
                                            value={detail.partner_association_name}
                                        />
                                    )}

                                    {hasValue(detail.partner_city) && (
                                        <InfoItem
                                            label="Kota Group"
                                            value={detail.partner_city}
                                        />
                                    )}

                                    {hasValue(detail.partner_province) && (
                                        <InfoItem
                                            label="Provinsi Group"
                                            value={detail.partner_province}
                                        />
                                    )}

                                    {hasValue(detail.partner_phone) && (
                                        <InfoItem
                                            label="Nomor Telepon Group"
                                            value={detail.partner_phone}
                                        />
                                    )}

                                    {hasValue(detail.partner_contact_person) && (
                                        <InfoItem
                                            label="PIC Group"
                                            value={detail.partner_contact_person}
                                        />
                                    )}

                                    {hasValue(detail.partner_branch_name) && (
                                        <InfoItem
                                            label="Nama Cabang"
                                            value={detail.partner_branch_name}
                                        />
                                    )}

                                    {hasValue(detail.partner_branch_city) && (
                                        <InfoItem
                                            label="Kota Cabang"
                                            value={detail.partner_branch_city}
                                        />
                                    )}

                                    {hasValue(detail.partner_branch_province) && (
                                        <InfoItem
                                            label="Provinsi Cabang"
                                            value={detail.partner_branch_province}
                                        />
                                    )}

                                    {hasValue(detail.partner_branch_phone) && (
                                        <InfoItem
                                            label="Nomor Telepon Cabang"
                                            value={detail.partner_branch_phone}
                                        />
                                    )}

                                    {hasValue(detail.partner_branch_contact_person) && (
                                        <InfoItem
                                            label="PIC Cabang"
                                            value={detail.partner_branch_contact_person}
                                        />
                                    )}

                                    {hasValue(detail.sales_person_name) && (
                                        <InfoItem
                                            label="Nama Sales"
                                            value={detail.sales_person_name}
                                        />
                                    )}

                                    {hasValue(detail.segment_name) && (
                                        <InfoItem
                                            label="Segmen"
                                            value={detail.segment_name}
                                        />
                                    )}

                                    {hasValue(detail.segment_detail_name) && (
                                        <InfoItem
                                            label="Detail Segmen"
                                            value={detail.segment_detail_name}
                                        />
                                    )}

                                    {hasValue(detail.sub_segment_detail_name) && (
                                        <InfoItem
                                            label="Sub Segmen"
                                            value={detail.sub_segment_detail_name}
                                        />
                                    )}

                                    {hasValue(detail.segment_option_name) && (
                                        <InfoItem
                                            label="Pilihan Segmen"
                                            value={detail.segment_option_name}
                                        />
                                    )}

                                    {hasValue(detail.access_tour_leader) && (
                                        <InfoItem
                                            label="Akses Tour Leader"
                                            value={detail.access_tour_leader}
                                        />
                                    )}
                                </div>

                                {/* INFORMASI KEDATANGAN & STATUS */}

                                {(hasValue(detail.arrival_date) ||
                                    hasValue(detail.arrival_type) ||
                                    hasValue(detail.arrival_time) ||
                                    hasValue(detail.status_label || detail.status)) && (
                                        <div className="flex flex-col gap-5 border-l border-slate-200 pl-5 dark:border-slate-700">
                                            {hasValue(detail.arrival_date) && (
                                                <InfoItem
                                                    label="Tanggal Kedatangan"
                                                    value={formatDate(detail.arrival_date)}
                                                />
                                            )}

                                            {hasValue(detail.arrival_type) && (
                                                <div>
                                                    <p className="mb-1 text-sm text-muted-foreground">
                                                        Tipe Kedatangan
                                                    </p>

                                                    {String(detail.arrival_type).toLowerCase() === "early" ? (
                                                        <Badge className="gap-1.5 border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                                                            <AlertTriangle className="h-3.5 w-3.5" />
                                                            EARLY - PERHATIAN
                                                        </Badge>
                                                    ) : (
                                                        <Badge variant="secondary">
                                                            {String(detail.arrival_type).toUpperCase()}
                                                        </Badge>
                                                    )}
                                                </div>
                                            )}

                                            {hasValue(detail.arrival_time) && (
                                                <InfoItem
                                                    label="Jam Kedatangan"
                                                    value={formatTime(detail.arrival_time)}
                                                />
                                            )}

                                            {hasValue(detail.status_label || detail.status) && (
                                                <InfoItem
                                                    label="Status Reservasi"
                                                    value={
                                                        detail.status_label ||
                                                        detail.status
                                                    }
                                                />
                                            )}
                                        </div>
                                    )}

                                {/* DESKRIPSI */}

                                {hasValue(detail.notes) && (
                                    <div className="col-span-full mt-2 border-t border-slate-200 pt-5 dark:border-slate-700">
                                        <InfoItem
                                            label="Deskripsi"
                                            value={
                                                <p className="text-sm italic leading-relaxed text-slate-600 dark:text-slate-300">
                                                    "{detail.notes}"
                                                </p>
                                            }
                                        />
                                    </div>
                                )}
                            </div>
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

                        <SROHistoryApproval approvals={(detail.approvals ?? []).map((approval) => ({
                            action: approvalActionLabels[approval.action.replaceAll("-", "_")] ?? approval.action,
                            name: approval.employee_name ?? "-",
                            grade: approval.grade ?? approval.position ?? approval.department ?? "-",
                        }))} />

                        {/* EVENT ORDER */}

                        <DetailSection
                            icon={Building2Icon}
                            title="Event Order"
                            variant="orange"
                        >
                            <div className="space-y-4 p-5">
                                {eventOrders.filter((item) => item.department_id !== IR_DEPARTMENT_ID || item === firstIrOrder,
                                ).map((item) => (
                                    <EventOrderContent
                                        key={item.id}
                                        item={item}
                                        irItems={irItems}
                                        irOrders={item === firstIrOrder ? irOrders : undefined}
                                        onEdit={item === firstIrOrder && editIrOrder ? () => setEditingEventOrderId(editIrOrder.id) : undefined}
                                    />
                                ))}
                            </div>
                        </DetailSection>
                    </Tabs.Panel>

                    <Tabs.Panel value="tiket" keepMounted className="h-full min-h-0">
                        {ticketTabVisited && (
                            <DaftarTiket
                                key={`${detail.id}-${ticketListVersion}`}
                                salesOrderId={Number(detail.id)}
                                salesOrderNumber={detail.sales_order_number}
                                ticketCreatedCount={ticketCreatedCount}
                                remainingCreateCount={remainingCreateCount}
                                ticketPrintedCount={ticketPrintedCount}
                                onSuccess={refreshTickets}
                                renderActions={(disabled) =>
                                    <>
                                        {showCreateTicket && (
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
                                        {showPrintTicket && (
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
                                }
                            />
                        )}
                    </Tabs.Panel>

                </DetailPageLayout>
            </Tabs.Root>

            {editingEventOrder && canEditEventOrder(editingEventOrder) && (
                <CreateEventOrderModal
                    open
                    mode="serving-location"
                    key={editingEventOrder.id}
                    initialData={editingEventOrder}
                    onClose={() => setEditingEventOrderId(null)}
                    onSubmit={handleSubmitServingLocation}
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

            {openCreateTicket && (
                <CreateTicketModal
                    onClose={() => setOpenCreateTicket(false)}
                    salesOrderId={Number(detail.id)}
                    ticket_created_count={ticketCreatedCount}
                    total_ticket_count={totalTicketCount}
                    ticket_printed_count={ticketPrintedCount}
                    ticket_used_count={ticketUsedCount}
                    onSuccess={refreshTickets}
                />
            )}

            {/* MODAL CETAK TIKET */}

            <CetakTiketModal
                open={openPrintTicket}
                onClose={() => setOpenPrintTicket(false)}
                salesOrderId={Number(detail.id)}
                ticket_created_count={ticketCreatedCount}
                ticket_printed_count={ticketPrintedCount}
                items={detail.items ?? []}
                onSuccess={refreshTickets}
            />

        </>
    );
};

export default DetailReservasi;
