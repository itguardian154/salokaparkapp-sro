export function getReportBodyCellClassName(columnId: string) {
  switch (columnId) {
    case "travel":
      return "bg-sekunder-20 dark:bg-sky-950/30";
    case "customer":
      return "bg-blue-50 dark:bg-violet-950/30";
    case "payment_details":
      return "bg-sekunder-20 dark:bg-emerald-950/30";
    default:
      return "";
  }
}
