import { Navigate } from "react-router-dom";
import { getNotificationEntryPath } from "../utils/notification-link";

export default function NotificationEntryRedirect() {
  const target = getNotificationEntryPath(new URL(window.location.href));
  const departmentId =
    sessionStorage.getItem("idDepartemen") ??
    localStorage.getItem("idDepartemen");

  if (departmentId === "DP017" && target === "/dashboard") {
    return <Navigate to="/arrival-control" replace />;
  }

  return <Navigate to={target} replace />;
}
