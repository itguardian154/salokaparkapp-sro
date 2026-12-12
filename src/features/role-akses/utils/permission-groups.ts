import type { RoleAksesPermission } from "../types/role-akses";

export function groupRolePermissions(permissions: readonly RoleAksesPermission[] = []) {
  const groups = new Map<string, RoleAksesPermission[]>();

  for (const permission of permissions) {
    const separator = permission.name.indexOf(".");
    const group = separator > 0 ? permission.name.slice(0, separator) : "lainnya";
    const entries = groups.get(group);
    if (entries) entries.push(permission);
    else groups.set(group, [permission]);
  }

  return [...groups].sort(([first], [second]) => first.localeCompare(second));
}

export function formatPermissionGroupName(group: string) {
  return group
    .split(/[-_.]/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ") || group;
}
