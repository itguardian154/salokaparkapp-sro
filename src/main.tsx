import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import "./index.css";

import { ThemeProvider } from "./components/theme-provider";
import { Toaster } from "./components/ui/toast";

import Layout from "./layouts/Sidebar/layout";
import AuthBootstrap from "./features/auth/components/auth";

import DashboardPage from "./features/dashboard/pages/dashboard";
import MasterProdukPage from "./features/master/master-produk/pages/master-produk";
import MasterAgentPage from "./features/master/master-agen/pages/master-agen";
import MasterKategoriProdukPage from "./features/master/kategori-produk/pages/kategori-produk";
import CustomerPage from "./features/customers/pages/customers";

import InvoicePage from "./features/invoice/pages/invoice";

import KonfigurasiInvoicePage from "./features/konfigurasi/invoice/pages/konfigurasi-invoice";
import HolidayPage from "./features/konfigurasi/hari-libur/pages/holiday";
import PaymentMetodePage from "./features/konfigurasi/metode/pages/payment-methods";
import RoleAksesPage from "./features/role-akses/pages/role-akses";
import DetailInvoice from "./features/invoice/components/detail-invoice";
import CreateReservasi from "./features/reservasi/components/create-reservasi";
import DetailReservasi from "@/features/reservasi/components/detail-reservasi";
import MasterSegmentPage from "./features/master/master-segment/pages/master-segment";
import MasterLokasiPenyajianPage from "./features/master/lokasi-penyajian/pages/lokasi-penyajian";
import ReservasiPage from "./features/reservasi/pages/reservasi";
import ArrivalCotrolPage from "./features/arrival-control/pages/arrival-control";
import RefundPage from "./features/ticket-adjustment/refund/pages/refund";
import RefundDetailPage from "./features/ticket-adjustment/refund/components/detail-refund";
import ReschedulePage from "./features/ticket-adjustment/reschedule/pages/reschedule";
import RescheduleDetailPage from "./features/ticket-adjustment/reschedule/components/detail-reschedule";
import ReportPage from "./features/reports/pages/reports";
import DepositPage from "./features/ticket-adjustment/deposit/pages/deposit";
import DepositDetailPage from "./features/ticket-adjustment/deposit/pages/detail-deposit";
import MasterAkunBankPage from "./features/master/master-bank/pages/akun-bank";
import NotificationEntryRedirect from "./features/notifications/components/notification-entry-redirect";
import EventOrderPage from "./features/event-order/pages/event-order";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider defaultTheme="light" storageKey="theme">
      <Toaster>
        <AuthBootstrap>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<NotificationEntryRedirect />} />
              <Route element={<Layout />}>
                <Route path="/dashboard" element={<DashboardPage />} />

                {/* Master */}
                <Route path="/master/produk" element={<MasterProdukPage />} />
                <Route
                  path="/master/produk/detail/:id"
                  element={<MasterProdukPage />}
                />
                <Route path="/master/agen" element={<MasterAgentPage />} />
                <Route
                  path="/master/kategori-produk"
                  element={<MasterKategoriProdukPage />}
                />
                <Route path="/master/segmen" element={<MasterSegmentPage />} />
                <Route
                  path="/master/lokasi-penyajian"
                  element={<MasterLokasiPenyajianPage />}
                />

                <Route
                  path="/master/akun-bank"
                  element={<MasterAkunBankPage />}
                />

                {/* customer */}
                <Route path="/customers" element={<CustomerPage />} />

                {/* Konfigurasi */}
                <Route
                  path="/konfigurasi-invoice"
                  element={<KonfigurasiInvoicePage />}
                />
                <Route
                  path="/konfigurasi-hari-libur"
                  element={<HolidayPage />}
                />
                <Route
                  path="/konfigurasi-metode-pembayaran"
                  element={<PaymentMetodePage />}
                />

                {/* Invoice */}
                <Route path="/invoice" element={<InvoicePage />} />
                <Route
                  path="/invoice/create"
                  element={<DetailInvoice mode="create" />}
                />
                <Route
                  path="/invoice/detail/:id"
                  element={<DetailInvoice mode="detail" />}
                />

                {/* Role Akses */}
                <Route path="/role-akses" element={<RoleAksesPage />} />

                {/* Reservasi */}
                <Route path="/reservation" element={<ReservasiPage />} />
                <Route
                  path="/reservation/create"
                  element={<CreateReservasi />}
                />
                <Route
                  path="/reservation/detail/:id"
                  element={<DetailReservasi />}
                />

                {/* Arrival Control */}
                <Route
                  path="/arrival-control"
                  element={<ArrivalCotrolPage />}
                />

                <Route
                  path="/ticket-adjustment/refund"
                  element={<RefundPage />}
                />
                <Route
                  path="/ticket-adjustment/refund/detail/:id"
                  element={<RefundDetailPage />}
                />
                <Route
                  path="/ticket-adjustment/reschedule"
                  element={<ReschedulePage />}
                />
                <Route
                  path="/ticket-adjustment/reschedule/detail/:id"
                  element={<RescheduleDetailPage />}
                />
                <Route
                  path="/ticket-adjustment/deposit"
                  element={<DepositPage />}
                />
                <Route
                  path="/ticket-adjustment/deposit/detail/:id"
                  element={<DepositDetailPage />}
                />

                <Route path="/reports" element={<ReportPage />} />

                <Route
                  path="/event-order/daftar"
                  element={<EventOrderPage />}
                />
              </Route>
            </Routes>
          </BrowserRouter>
        </AuthBootstrap>
      </Toaster>
    </ThemeProvider>
  </StrictMode>,
);
