import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

import { AppSidebar } from "./app-sidebar";
import { Separator } from "@/components/ui/separator";
import { Outlet } from "react-router-dom";
import { ModeToggle } from "@/components/mode-toggle";
import NotificationBell from "@/features/notifications/components/notification-bell";

export default function Layout() {

  return (
    <SidebarProvider>
      <AppSidebar />

      <SidebarInset
        className="h-svh min-h-0 min-w-0 overflow-hidden"
      >
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 dark:border-slate-700 dark:bg-slate-800">
          <div className="flex items-center gap-2">
            <SidebarTrigger />

            <Separator orientation="vertical" className="h-8" />
            <ModeToggle />
          </div>

          <div className="flex items-center gap-3">
            <NotificationBell />


            <strong className="text-xl uppercase tracking-wider">
              SRO
            </strong>
          </div>

        </header>

        <main
          className="flex flex-1 flex-col gap-4 p-4 min-h-0 min-w-0 overflow-hidden"
        >
          <Outlet />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
