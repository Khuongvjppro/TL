import React from "react";
import { View, Text, StyleSheet, Platform } from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { removeRealtimeNotification } from "../store/realtimeSlice";

const TYPE_STYLES = {
  ORDER_CREATED: { bg: "#DFF6DD", text: "#1F7A1F", title: "Đơn mới" },
  ORDER_ITEM_ADDED: { bg: "#E6F4FF", text: "#135C9E", title: "Thêm món" },
  ORDER_ITEM_UPDATED: {
    bg: "#FFF4DB",
    text: "#8A5B00",
    title: "Cập nhật món",
  },
  ORDER_ITEM_CANCELLED: {
    bg: "#FFE5E5",
    text: "#9B2020",
    title: "Hủy món",
  },
  ORDER_STATUS_CHANGED: {
    bg: "#ECE7FF",
    text: "#4D2FA6",
    title: "Đổi trạng thái đơn",
  },
  PAYMENT_SUCCESS: {
    bg: "#E2FAE8",
    text: "#176B35",
    title: "Thanh toán thành công",
  },
  DEFAULT: { bg: "#F0F0F0", text: "#444", title: "Realtime" },
};

export default function RealtimeBanner({ navigationRef }) {
  const dispatch = useDispatch();
  const notifications = useSelector((state) => state.realtime.notifications);
  const isConnected = useSelector((state) => state.realtime.isConnected);
  const [currentRoute, setCurrentRoute] = React.useState("");

  React.useEffect(() => {
    if (!navigationRef) return;

    const checkRoute = () => {
      if (navigationRef.isReady()) {
        const route = navigationRef.getCurrentRoute();
        if (route) {
          setCurrentRoute(route.name);
        }
      }
    };

    // Initial check
    checkRoute();

    const unsubscribe = navigationRef.addListener("state", () => {
      checkRoute();
    });

    return unsubscribe;
  }, [navigationRef]);

  React.useEffect(() => {
    const timers = notifications.map((item) =>
      setTimeout(() => {
        dispatch(removeRealtimeNotification(item.id));
      }, 4200),
    );

    return () => {
      timers.forEach((t) => clearTimeout(t));
    };
  }, [notifications, dispatch]);

  if (currentRoute === "Login" || currentRoute === "Register") return null;

  if (!notifications.length && isConnected) return null;

  return (
    <View style={styles.wrap} pointerEvents="none">
      <View
        style={[
          styles.statusChip,
          isConnected ? styles.online : styles.offline,
        ]}
      >
        <View
          style={[
            styles.statusDot,
            isConnected ? styles.dotOnline : styles.dotOffline,
          ]}
        />
        <Text style={styles.statusText}>
          {isConnected ? "Realtime đang hoạt động" : "Đang kết nối lại..."}
        </Text>
        {!!notifications.length && (
          <View style={styles.countPill}>
            <Text style={styles.countText}>{notifications.length}</Text>
          </View>
        )}
      </View>
      {notifications.map((item) => {
        const config = TYPE_STYLES[item.type] || TYPE_STYLES.DEFAULT;
        return (
          <View
            key={item.id}
            style={[
              styles.card,
              { backgroundColor: config.bg, borderColor: config.text },
            ]}
          >
            <Text style={[styles.title, { color: config.text }]}>
              {config.title}
            </Text>
            <Text style={styles.body} numberOfLines={2}>
              {item.message || "Có cập nhật mới"}
            </Text>
            <Text style={styles.meta}>
              {item.orderId ? `Đơn #${item.orderId}` : ""}
              {item.tableId ? ` • Bàn ${item.tableId}` : ""}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    top: Platform.OS === "ios" ? 56 : 36,
    left: 12,
    right: 12,
    zIndex: 9999,
    gap: 8,
  },
  statusChip: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 2,
  },
  online: {
    backgroundColor: "#E7F7EB",
    borderColor: "#C9E7D0",
  },
  offline: {
    backgroundColor: "#FAF0F1",
    borderColor: "#E5D3D6",
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
  },
  dotOnline: { backgroundColor: "#1F7A1F" },
  dotOffline: { backgroundColor: "#B36A00" },
  statusText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#721827",
  },
  countPill: {
    minWidth: 20,
    height: 20,
    borderRadius: 999,
    backgroundColor: "#8C1D31",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  countText: {
    color: "#fff",
    fontSize: 10,
    fontWeight: "900",
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    elevation: 3,
  },
  title: {
    fontWeight: "800",
    fontSize: 13,
  },
  body: {
    marginTop: 3,
    color: "#2E2E2E",
    fontSize: 12,
  },
  meta: {
    marginTop: 4,
    color: "#666",
    fontSize: 11,
    fontWeight: "600",
  },
});
