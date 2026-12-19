import { Navigate } from "react-router-dom";
import { getNotificationEntryPath } from "../utils/notification-link";

export default function NotificationEntryRedirect() {
  const target = getNotificationEntryPath(new URL(window.location.href));
  return <Navigate to={target} replace />;
}
