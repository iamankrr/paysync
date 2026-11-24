import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { io } from "socket.io-client";
import {
  getNotificationsRequest,
  markAllNotificationsReadRequest,
  markNotificationReadRequest,
} from "../api/notifications";
import { TOKEN_KEY } from "../api/client";
import { useAuth } from "../hooks/useAuth";
import { useToast } from "../hooks/useToast";
import type { NotificationItem } from "../types/notifications";
import { NotificationContext, type NotificationContextValue } from "./NotificationContext";

// VITE_API_URL = http://localhost:4000/api  ->  socket origin = http://localhost:4000
const SOCKET_ORIGIN = new URL(import.meta.env.VITE_API_URL).origin;

export function NotificationProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const userId = user?.id;

  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await getNotificationsRequest();
      setNotifications(data.notifications);
      setUnreadCount(data.unreadCount);
    } catch {
      // Bell ka data na aaye to baaki app chalta rahe
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!userId) return;
    void refresh();

    const socket = io(SOCKET_ORIGIN, {
      // Function: har reconnect par latest token jata hai
      auth: (cb) => cb({ token: localStorage.getItem(TOKEN_KEY) ?? "" }),
      transports: ["websocket"],
    });

    socket.on("notification:new", (n: NotificationItem) => {
      setNotifications((prev) => (prev.some((p) => p.id === n.id) ? prev : [n, ...prev].slice(0, 50)));
      setUnreadCount((c) => c + 1);
      showToast(`${n.title}: ${n.body}`);
    });

    // Disconnect ke dauraan jo miss hua, reconnect par wapas le aao
    socket.io.on("reconnect", () => void refresh());

    return () => {
      socket.disconnect();
    };
  }, [userId, refresh, showToast]);

  const markRead = useCallback(
    async (id: string) => {
      const target = notifications.find((n) => n.id === id);
      if (!target || target.readAt) return;
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
      try {
        await markNotificationReadRequest(id);
      } catch {
        void refresh();
      }
    },
    [notifications, refresh],
  );

  const markAllRead = useCallback(async () => {
    const now = new Date().toISOString();
    setNotifications((prev) => prev.map((n) => (n.readAt ? n : { ...n, readAt: now })));
    setUnreadCount(0);
    try {
      await markAllNotificationsReadRequest();
    } catch {
      void refresh();
    }
  }, [refresh]);

  const value = useMemo<NotificationContextValue>(
    () => ({ notifications, unreadCount, loading, markRead, markAllRead }),
    [notifications, unreadCount, loading, markRead, markAllRead],
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
