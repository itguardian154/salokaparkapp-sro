import { Badge } from "@/components/ui/badge";

function getStatusVariant(status: string) {
  switch (status.trim().toLowerCase()) {
    case "done":
      return "success";
    case "pending":
    case "waiting_department_approval":
      return "warning";
    default:
      return "muted";
  }
}

export default function OverviewStatusBadge({ status, label }: {
  status: string;
  label: string;
}) {
  return <Badge variant={getStatusVariant(status)}>{label}</Badge>;
}
