import { useState, type MouseEvent } from "react";
import { Bell, Loader2, RefreshCw, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn, formatDateTime } from "@/lib/utils";
import { toast } from "@/components/ui/toast";
import useNotifications from "../hooks/use-notification";
import { resolveNotificationUrl } from "../utils/notification-link";
import "./notification-bell.css";

const SEEN_NOTIFICATIONS_KEY = "sro_seen_notification_ids";

function getSeenNotificationIds(): Set<string> {
  try {
    const stored: unknown = JSON.parse(
      sessionStorage.getItem(SEEN_NOTIFICATIONS_KEY) ?? "[]",
    );
    const ids = Array.isArray(stored)
      ? stored.filter((id): id is string => typeof id === "string")
      : [];
    return new Set(ids);
  } catch {
    return new Set();
  }
}

export default function NotificationBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [seenNotificationIds, setSeenNotificationIds] = useState(getSeenNotificationIds);

  const {
    notifications,
    unreadCount,
    loading,
    loadError,
    markAsRead,
    refresh,
  } = useNotifications();

  const hasUnread = unreadCount > 0;
  const attention = hasUnread && !open;
  const hasUnseenNotifications = notifications.some(
    (item) => !seenNotificationIds.has(item.id),
  );
  const showNewFlag = !open && hasUnread && hasUnseenNotifications;

  const handleOpenChange = (nextOpen: boolean) => {
    if ((nextOpen || open) && hasUnseenNotifications) {
      const nextSeenIds = new Set(seenNotificationIds);
      for (const { id } of notifications) nextSeenIds.add(id);
      setSeenNotificationIds(nextSeenIds);

      try {
        sessionStorage.setItem(
          SEEN_NOTIFICATIONS_KEY,
          JSON.stringify([...nextSeenIds]),
        );
      } catch {
        // Keep the seen state available until the component unmounts.
      }
    }

    setOpen(nextOpen);
    if (nextOpen) refresh();
  };

  const handleMarkAsRead = async (id: string) => {
    setUpdatingId(id);

    try {
      await markAsRead(id);
    } catch {
      toast.add({
        title: "Gagal menandai notifikasi sebagai dibaca",
        type: "error",
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const handleOpenNotification = (
    event: MouseEvent<HTMLAnchorElement>,
    id: string,
    target: URL,
  ) => {
    if (
      event.button !== 0 ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey ||
      event.altKey
    ) return;

    event.preventDefault();
    handleOpenChange(false);

    if (target.origin === window.location.origin) {
      void handleMarkAsRead(id);
      navigate({
        pathname: target.pathname,
        search: target.search,
        hash: target.hash,
      });
      return;
    }

    void handleMarkAsRead(id).then(() => {
      window.location.assign(target.href);
    });
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger
        render={
          <Button
            variant="ghost"
            size="icon-lg"
            className="relative isolate size-10 overflow-visible rounded-full border-amber-300 bg-amber-400 text-amber-950 shadow-sm shadow-amber-500/30 transition hover:scale-105 hover:bg-amber-500 hover:text-amber-950 active:scale-95 aria-expanded:bg-amber-400 aria-expanded:text-amber-950 aria-expanded:ring-2 aria-expanded:ring-amber-400/50 motion-reduce:transition-none motion-reduce:hover:scale-100 dark:hover:bg-amber-500"
          />
        }
        aria-label={`Notifikasi, ${unreadCount} belum dibaca${showNewFlag ? ", ada notifikasi baru" : ""}`}
      >
        {attention && (
          <span
            aria-hidden="true"
            className="notification-bell-halo pointer-events-none absolute inset-0 -z-10 rounded-full border border-amber-400"
          />
        )}
        <Bell
          aria-hidden="true"
          className={cn("size-5 fill-yellow-100/70 stroke-[2.2]", attention && "notification-bell-ring")}
        />
        {hasUnread && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 -right-1 flex items-center gap-1"
          >
            {showNewFlag && (
              <span className="rounded-sm bg-primer-80 px-1.5 py-1 text-[9px] font-semibold leading-none text-white ring-1 ring-white dark:ring-slate-800">
                Baru
              </span>
            )}
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-white dark:ring-slate-800">
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          </span>
        )}
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-96 max-w-[calc(100vw-2rem)] gap-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-0 shadow-md ring-0 dark:border-slate-700 dark:bg-slate-800"
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-4 py-2.5 dark:border-slate-700">
          <PopoverTitle className="text-sm font-semibold">Notifikasi</PopoverTitle>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Perbarui notifikasi"
              title="Perbarui notifikasi"
              disabled={loading}
              onClick={refresh}
              className="text-slate-500 dark:text-slate-300"
            >
              <RefreshCw
                aria-hidden="true"
                className={cn("size-4", loading && "motion-safe:animate-spin")}
              />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Tutup notifikasi"
              onClick={() => handleOpenChange(false)}
              className="text-slate-500 dark:text-slate-300"
            >
              <X aria-hidden="true" className="size-4" />
            </Button>
          </div>
        </div>

        <div
          className="max-h-[min(25rem,55dvh)] overflow-y-auto overscroll-contain"
          aria-busy={loading}
        >
          {loadError && (
            <div
              role="alert"
              className="flex flex-col items-center gap-2 px-4 py-4 text-center text-xs text-red-600 dark:text-red-400"
            >
              <p>{loadError}</p>
              <Button variant="outline" size="sm" onClick={refresh}>
                Coba lagi
              </Button>
            </div>
          )}

          {loading && notifications.length === 0 ? (
            <div
              role="status"
              className="flex items-center justify-center gap-2 px-4 py-8 text-sm text-slate-500 dark:text-slate-400"
            >
              <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />
              Memuat notifikasi...
            </div>
          ) : notifications.length === 0 && !loadError ? (
            <p className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Tidak ada notifikasi.
            </p>
          ) : (
            notifications.map((item) => {
              const target = resolveNotificationUrl(item.action_url);
              const itemClassName = "group block w-full cursor-pointer px-4 py-3 text-left hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-amber-500 disabled:opacity-60 dark:hover:bg-slate-700/50";
              const summary = (
                <>
                  <span className="block break-words text-sm font-semibold text-slate-800 group-hover:underline dark:text-slate-100">
                    {item.title || "Notifikasi"}
                  </span>
                  {item.message && (
                    <span className="mt-1 block whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      {item.message}
                    </span>
                  )}
                  {item.created_at && (
                    <time
                      dateTime={item.created_at}
                      className="mt-2 block text-[11px] text-slate-500 dark:text-slate-400"
                    >
                      {formatDateTime(item.created_at, "DD/MM/YYYY HH:mm")}
                    </time>
                  )}
                </>
              );

              return (
                <article
                  key={item.id}
                  className="border-b border-slate-200 last:border-b-0 dark:border-slate-700"
                >
                  {target ? (
                    <a
                      href={target.href}
                      onClick={(event) => handleOpenNotification(event, item.id, target)}
                      className={itemClassName}
                    >
                      {summary}
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled={updatingId !== null}
                      aria-busy={updatingId === item.id}
                      className={itemClassName}
                      onClick={() => void handleMarkAsRead(item.id)}
                    >
                      {summary}
                    </button>
                  )}
                </article>
              );
            })
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
