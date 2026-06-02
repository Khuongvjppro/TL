import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchOrders, fetchMyOrders } from "../store/orderSlice";
import { fetchTables } from "../store/tableSlice";
import { fetchDailyReport, fetchMonthlyReport } from "../store/reportSlice";
import {
  pushRealtimeNotification,
  setRealtimeConnected,
} from "../store/realtimeSlice";
import { getRoleKey } from "../utils/userDisplay";
import { connectRealtime, disconnectRealtime } from "./realtimeClient";
import { registerForPushNotificationsAsync } from "../utils/notificationHelper";
import { registerPushToken } from "../api/authApi";

export default function RealtimeBootstrap() {
  const dispatch = useDispatch();
  const token = useSelector((state) => state.auth.token);
  const userRole = useSelector((state) => state.auth.user?.role);
  const reconnectTimerRef = React.useRef(null);
  const reconnectAttemptRef = React.useRef(0);
  const activeRef = React.useRef(true);
  const recentEventMapRef = React.useRef(new Map());

  React.useEffect(() => {
    activeRef.current = true;

    const clearReconnectTimer = () => {
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    };

    if (!token) {
      activeRef.current = false;
      clearReconnectTimer();
      reconnectAttemptRef.current = 0;
      dispatch(setRealtimeConnected(false));
      disconnectRealtime();
      return undefined;
    }

    // Đăng ký nhận thông báo đẩy cho người dùng đăng nhập thành công
    const setupPushNotifications = async () => {
      try {
        const pushToken = await registerForPushNotificationsAsync();
        if (pushToken) {
          await registerPushToken(pushToken);
          console.log("Đăng ký push token với backend thành công.");
        }
      } catch (err) {
        console.log("Lỗi đăng ký push token:", err);
      }
    };
    setupPushNotifications();

    const role = getRoleKey(userRole) || userRole;
    let refreshTimer = null;

    const refreshByRole = () => {
      if (role === "ADMIN" || role === "MANAGER" || role === "STAFF") {
        dispatch(fetchOrders());
        dispatch(fetchTables());
      }

      if (role === "ADMIN" || role === "MANAGER") {
        dispatch(fetchDailyReport());
        dispatch(fetchMonthlyReport({}));
      }

      if (role === "CUSTOMER") {
        dispatch(fetchMyOrders());
      }
    };

    const scheduleReconnect = () => {
      if (!activeRef.current || !token) return;
      clearReconnectTimer();

      reconnectAttemptRef.current += 1;
      const delay = Math.min(
        8000,
        500 * 2 ** (reconnectAttemptRef.current - 1),
      );

      reconnectTimerRef.current = setTimeout(() => {
        if (!activeRef.current || !token) return;
        startConnection();
      }, delay);
    };

    const isDuplicateEvent = (event) => {
      const signature = [
        event?.type || "DEFAULT",
        event?.orderId || "-",
        event?.tableId || "-",
        event?.message || "-",
      ].join("|");
      const now = Date.now();
      const seenAt = recentEventMapRef.current.get(signature);
      recentEventMapRef.current.set(signature, now);

      for (const [key, timestamp] of recentEventMapRef.current.entries()) {
        if (now - timestamp > 1500) {
          recentEventMapRef.current.delete(key);
        }
      }

      return seenAt && now - seenAt < 1200;
    };

    const handleOpen = () => {
      reconnectAttemptRef.current = 0;
      clearReconnectTimer();
      dispatch(setRealtimeConnected(true));
    };

    const handleClose = () => {
      dispatch(setRealtimeConnected(false));
      scheduleReconnect();
    };

    const startConnection = () => {
      connectRealtime({
        onOpen: handleOpen,
        onClose: handleClose,
        onMessage: (event) => {
          if (isDuplicateEvent(event)) return;

          dispatch(
            pushRealtimeNotification({
              type: event?.type || "DEFAULT",
              orderId: event?.orderId || null,
              tableId: event?.tableId || null,
              message: event?.message || "Có cập nhật realtime mới",
            }),
          );

          if (refreshTimer) clearTimeout(refreshTimer);
          refreshTimer = setTimeout(() => {
            refreshByRole();
          }, 300);
        },
      });
    };

    startConnection();

    return () => {
      activeRef.current = false;
      clearReconnectTimer();
      if (refreshTimer) clearTimeout(refreshTimer);
      dispatch(setRealtimeConnected(false));
      disconnectRealtime();
    };
  }, [dispatch, token, userRole]);

  return null;
}
