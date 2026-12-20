"use client";

import * as React from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from "@/components/ui/sidebar";
import {
  FaCalendarDays,
  FaChartPie,
  FaChartSimple,
  FaDatabase,
  FaFileInvoice,
  FaMapPin,
  FaTicket,
  FaUserGroup,
  FaUserLock,
} from "react-icons/fa6";
import { NavMain } from "./nav-main";
import { NavLink } from "react-router-dom";
import { MdOutlineSettingsInputComponent } from "react-icons/md";

// This is sample data.
export const navMainItems: {
  title: string;
  url: string;
  icon?: React.ReactNode;
  isActive?: boolean;
  permission?: string;
  items?: { title: string; url: string; permission?: string }[];
}[] = [
  {
    title: "Dashboard",
    url: "/dashboard",
    icon: <FaChartSimple />,
  },
  {
    title: "Master Data",
    url: "/master/produk",
    icon: <FaDatabase />,
    isActive: true,
    items: [
      {
        title: "Produk",
        url: "/master/produk",
        permission: "product.view",
      },
      {
        title: "Agen",
        url: "/master/agen",
        permission: "partner.view"
      },
      {
        title: "Kategori Produk",
        url: "/master/kategori-produk",
        permission: "product-category.view",
      },
      {
        title: "Segmen",
        url: "/master/segmen",
        permission: "segment.view",
      },
      {
        title: "Lokasi Penyajian",
        url: "/master/lokasi-penyajian",
        permission: "location.view"
        
      },
      {
        title: "Akun Bank",
        url: "/master/akun-bank",
        permission: "bank-account.view"
      },
    ],
  },

  {
    title: "Konfigurasi",
    url: "/konfigurasi-tiket",
    icon: <MdOutlineSettingsInputComponent />,
    isActive: true,
    permission: "configuration.view",
    items: [
      {
        title: "Invoice",
        url: "/konfigurasi-invoice",
      },
      {
        title: "Hari Libur",
        url: "/konfigurasi-hari-libur",
      },
      {
        title: "Metode Pembayaran",
        url: "/konfigurasi-metode-pembayaran",
      },
    ],
  },

  {
    title: "Customers",
    url: "/customers",
    icon: <FaUserGroup />,
    permission: "customer.view",
  },
  {
    title: "Invoice",
    url: "/invoice",
    icon: <FaFileInvoice />,
    permission: "invoice.view",
  },
  {
    title: "Reservation",
    url: "/reservation",
    icon: <FaCalendarDays />,
    permission: "sales-order.view"
  },
  {
    title: "Ticket Adjustment",
    url: "/ticket-adjustment",
    icon: <FaTicket />,
    isActive: true,
    items: [
      {
        title: "Refund",
        url: "/ticket-adjustment/refund",
      },
      {
        title: "Reschedule",
        url: "/ticket-adjustment/reschedule",
      },
      {
        title: "Deposit",
        url: "/ticket-adjustment/deposit",
      },
    ],
  },
  {
    title: "Arrival Control",
    url: "/arrival-control",
    icon: <FaMapPin />,
  },
  {
    title: "Reports",
    url: "/reports",
    icon: <FaChartPie />,
  },
  {
    title: "Role Akses",
    url: "/role-akses",
    icon: <FaUserLock />,
  },
];

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar collapsible="icon" variant="sidebar" {...props}>
      <SidebarHeader className="p-1 md:p-2">
        <div className="mb-3 mt-2 flex h-auto w-full items-center justify-center md:mt-4">
          <NavLink
            to="https://salokapark.app/salokaparkapp"
            title="Saloka Park"
            className="group-data-[collapsible=icon]:w-32 block w-28"
          >
            <img
              src="/img/logo-saloka.png"
              alt="Logo Saloka"
              className="block h-auto w-full object-contain object-center"
            />
          </NavLink>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={navMainItems} />
      </SidebarContent>
      <SidebarFooter></SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
