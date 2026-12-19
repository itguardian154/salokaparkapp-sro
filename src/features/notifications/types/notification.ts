export type NotificationItem = {
  id: string;
  type: string;
  title: string;
  message: string;
  action_url: string | null;
  data: unknown;
  read_at: string | null;
  is_read: boolean;
  created_at: string | null;
};

export type NotificationResponse = {
  data: NotificationItem[];
  unread_count: number;
};