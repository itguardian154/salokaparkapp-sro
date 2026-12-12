import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import ActivitySheet from "@/components/activity/activity-sheet";
import type { ActivityItemData } from "@/components/activity/activity-item";
import DetailPageLayout from "@/components/detail-page/detail-page-ayout";
import DetailSection from "@/components/detail-page/detail-section";

import { FaUserShield } from "react-icons/fa";
import { ShieldCheck, KeyRound } from "lucide-react";

import type { RoleAksesDetail } from "../types/role-akses";
import { formatPermissionGroupName, groupRolePermissions } from "../utils/permission-groups";

type DetailRoleAksesProps = {
  open: boolean;
  roleAkses: RoleAksesDetail | null;
  loading: boolean;
  error: string | null;
  onClose: () => void;
};

type InfoItemProps = {
  label: string;
  value: ReactNode;
};

const InfoItem = ({ label, value }: InfoItemProps) => (
  <div className="grid min-w-0 gap-1 py-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-center">
    <dt className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
      {label}
    </dt>
    <dd className="min-w-0 wrap-anywhere text-sm font-semibold leading-relaxed text-slate-700 dark:text-slate-200">
      {value ?? "-"}
    </dd>
  </div>
);

const DetailRoleAkses = ({
  open,
  roleAkses,
  loading,
  error,
  onClose,
}: DetailRoleAksesProps) => {
  const [openActivity, setOpenActivity] = useState(false);
  const permissions = roleAkses?.permissions;
  const groupedPermissions = useMemo(() => groupRolePermissions(permissions), [permissions]);

  const activityLogs = useMemo<ActivityItemData[]>(
    () =>
      (roleAkses?.activities ?? []).map((activity) => ({
        id: activity.id,
        primaryText: activity.user?.name ?? "System",
        secondaryText: activity.description,
        occurredAt: activity.created_at,
        occurredAtLabel: activity.created_at_human,
        changes: activity.changes ?? {},
        action: activity.event,
        detailText:
          activity.event?.toLowerCase() === "created"
            ? "Data Role Akses berhasil ditambahkan."
            : undefined,
      })),
    [roleAkses?.activities],
  );

  if (!open) return null;

  return (
    <>
      <DetailPageLayout
        icon={FaUserShield}
        title="Detail Role Akses"
        subtitle={roleAkses?.name ?? "Detail data role akses"}
        onClose={onClose}
      >
        <DetailSection
          icon={ShieldCheck}
          title="Informasi Role Akses"
          className="w-full"
        >
          {loading ? (
            <p role="status" className="p-8 text-center text-sm text-slate-500">
              Memuat detail role akses...
            </p>
          ) : error ? (
            <p role="alert" className="p-8 text-center text-sm text-destructive">
              {error}
            </p>
          ) : roleAkses ? (
            <dl className="divide-y divide-slate-100 px-4 sm:px-6 dark:divide-slate-800">
              <InfoItem label="Nama Role" value={roleAkses.name} />
              <InfoItem
                label="Guard Name"
                value={<Badge variant="muted" className="max-w-full whitespace-normal">{roleAkses.guard_name}</Badge>}
              />
            </dl>
          ) : null}
        </DetailSection>

        {!loading && !error && roleAkses && (
          <DetailSection icon={KeyRound} title="Daftar Permission" className="w-full">
            <div className="space-y-4 p-4 sm:p-6">
              {groupedPermissions.length ? groupedPermissions.map(([group, entries]) => (
                <section key={group} className="w-full min-w-0 overflow-hidden rounded-xl border">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-slate-50 px-4 py-3 dark:bg-slate-800/70">
                    <h3 className="min-w-0 wrap-anywhere text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {formatPermissionGroupName(group)}
                    </h3>
                    <span className="text-xs text-muted-foreground">{entries.length} permission</span>
                  </div>
                  <ul className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-3">
                    {entries.map((permission) => (
                      <li key={permission.id} className="flex min-w-0 items-start gap-3 rounded-lg border p-3">
                        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-blue-500" aria-hidden="true" />
                        <div className="min-w-0">
                          <p className="wrap-anywhere text-sm font-medium text-slate-800 dark:text-slate-100">
                            {permission.name}
                          </p>
                          <p className="mt-1 wrap-anywhere text-xs text-muted-foreground">
                            Guard: {permission.guard_name}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              )) : (
                <p className="rounded-lg border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
                  Belum ada permission yang diberikan untuk role ini.
                </p>
              )}
            </div>
          </DetailSection>
        )}
      </DetailPageLayout>

      <ActivitySheet
        open={openActivity}
        onOpenChange={setOpenActivity}
        data={activityLogs}
      />
    </>
  );
};

export default DetailRoleAkses;
