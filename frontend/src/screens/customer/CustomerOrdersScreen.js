import React, { useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { fetchMyOrders } from "../../store/orderSlice";
import { logoutUser } from "../../store/authSlice";
import { getDisplayName } from "../../utils/userDisplay";
import { setItemQuantity } from "../../store/cartSlice";

const statusLabel = {
  PENDING: "Chờ xác nhận",
  PROCESSING: "Đang chuẩn bị",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
};

const statusColor = {
  PENDING: "#D88A00",
  PROCESSING: "#2468D9",
  COMPLETED: "#169B4A",
  CANCELLED: "#D43939",
};

const statusBgColor = {
  PENDING: "#FFF8EA",
  PROCESSING: "#EEF4FF",
  COMPLETED: "#ECFDF3",
  CANCELLED: "#FDF2F2",
};

export default function CustomerOrdersScreen({ navigation }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const { myList } = useSelector((state) => state.orders);

  useEffect(() => {
    if (!user) {
      Alert.alert("Cần đăng nhập", "Vui lòng đăng nhập để xem lịch sử đơn.", [
        {
          text: "Đăng nhập",
          onPress: () => navigation.navigate("Auth", { screen: "Login" }),
        },
      ]);
      return;
    }
    dispatch(fetchMyOrders());
  }, [dispatch, user, navigation]);

  const handleReorder = (orderItems) => {
    if (!orderItems || orderItems.length === 0) {
      Alert.alert("Lỗi", "Đơn hàng không có sản phẩm nào để đặt lại.");
      return;
    }
    
    orderItems.forEach((item) => {
      dispatch(setItemQuantity({ productId: item.productId, quantity: item.quantity }));
    });
    
    Alert.alert(
      "Đã thêm vào giỏ",
      "Đã sao chép các món từ đơn hàng cũ vào giỏ hàng của bạn.",
      [
        {
          text: "Đến giỏ hàng",
          onPress: () => navigation.navigate("CustomerCart"),
        },
        { text: "Tiếp tục duyệt", style: "cancel" },
      ]
    );
  };

  const renderOrderStatusTimeline = (status) => {
    if (status === "CANCELLED") {
      return (
        <View style={styles.cancelledTimeline}>
          <Ionicons name="close-circle" size={16} color="#D43939" />
          <Text style={styles.cancelledTimelineText}>Đơn hàng đã bị hủy bỏ</Text>
        </View>
      );
    }
    
    const steps = [
      { key: "PENDING", label: "Xác nhận" },
      { key: "PROCESSING", label: "Chuẩn bị" },
      { key: "COMPLETED", label: "Hoàn thành" },
    ];
    
    let activeIdx = 0;
    if (status === "PROCESSING") activeIdx = 1;
    if (status === "COMPLETED") activeIdx = 2;
    
    return (
      <View style={styles.timelineRow}>
        {steps.map((step, idx) => {
          const isDone = idx <= activeIdx;
          const isCurrent = idx === activeIdx;
          return (
            <React.Fragment key={step.key}>
              <View style={styles.timelineStep}>
                <View
                  style={[
                    styles.timelineDot,
                    isDone && styles.timelineDotDone,
                    isCurrent && styles.timelineDotCurrent,
                  ]}
                >
                  {isDone ? (
                    <Ionicons name="checkmark" size={10} color="#FFF" />
                  ) : (
                    <View style={styles.timelineDotInner} />
                  )}
                </View>
                <Text
                  style={[
                    styles.timelineStepLabel,
                    isDone && styles.timelineStepLabelDone,
                    isCurrent && styles.timelineStepLabelCurrent,
                  ]}
                >
                  {step.label}
                </Text>
              </View>
              {idx < steps.length - 1 && (
                <View
                  style={[
                    styles.timelineConnector,
                    idx < activeIdx && styles.timelineConnectorDone,
                  ]}
                />
              )}
            </React.Fragment>
          );
        })}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Lịch sử đơn hàng</Text>
            <Text style={styles.headerSub}>{user ? getDisplayName(user) : "Khách hàng thân thiết"}</Text>
          </View>
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={() => dispatch(logoutUser())}
          >
            <Ionicons name="log-out-outline" size={16} color="#FFF" />
            <Text style={styles.logoutText}>Thoát</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={myList}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.content}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.orderIdGroup}>
                <Ionicons name="receipt-outline" size={16} color="#721827" />
                <Text style={styles.id}>Đơn hàng #{item.id}</Text>
              </View>
              <View
                style={[
                  styles.statusBadge,
                  { backgroundColor: statusBgColor[item.status] || "#F5F5F5" },
                ]}
              >
                <View
                  style={[
                    styles.statusBadgeDot,
                    { backgroundColor: statusColor[item.status] || "#7F7F7F" },
                  ]}
                />
                <Text
                  style={[
                    styles.status,
                    { color: statusColor[item.status] || "#444" },
                  ]}
                >
                  {statusLabel[item.status] || item.status}
                </Text>
              </View>
            </View>

            {/* Timeline Progress */}
            <View style={styles.timelineContainer}>
              {renderOrderStatusTimeline(item.status)}
            </View>

            <View style={styles.divider} />

            <View style={styles.detailsRow}>
              <View style={styles.detailsCol}>
                <View style={styles.metaRow}>
                  <Ionicons name="time-outline" size={13} color="#8A8A8A" />
                  <Text style={styles.time}>
                    {new Date(item.createdAt).toLocaleString("vi-VN", {
                      hour: "2-digit",
                      minute: "2-digit",
                      day: "2-digit",
                      month: "2-digit",
                      year: "numeric",
                    })}
                  </Text>
                </View>
                
                <View style={styles.metaRow}>
                  <Ionicons name="cafe-outline" size={13} color="#8A8A8A" />
                  <Text style={styles.meta}>Số món: {item.items?.length || 0} sản phẩm</Text>
                </View>

                {!!item.deliveryAddress && (
                  <View style={styles.metaRow}>
                    <Ionicons name="pin-outline" size={13} color="#8A8A8A" />
                    <Text style={styles.meta} numberOfLines={1}>
                      Địa chỉ: {item.deliveryAddress}
                    </Text>
                  </View>
                )}
                
                <View style={styles.metaRow}>
                  <Ionicons name="cube-outline" size={13} color="#8A8A8A" />
                  <Text style={styles.meta}>
                    Bàn: {item.tableName || "Mang đi / Giao tận nơi"}
                  </Text>
                </View>
              </View>

              <View style={styles.priceCol}>
                <Text style={styles.priceLabel}>Tổng tiền</Text>
                <Text style={styles.priceValue}>
                  {Number(item.totalAmount || 0).toLocaleString()}đ
                </Text>
              </View>
            </View>

            {!!item.note && (
              <View style={styles.noteBox}>
                <Ionicons name="document-text-outline" size={12} color="#7A6855" />
                <Text style={styles.note} numberOfLines={2}>
                  Ghi chú: {item.note}
                </Text>
              </View>
            )}

            {/* Reorder Button */}
            <TouchableOpacity
              style={styles.reorderBtn}
              onPress={() => handleReorder(item.items)}
            >
              <Ionicons name="refresh" size={14} color="#721827" />
              <Text style={styles.reorderText}>Đặt lại đơn này</Text>
            </TouchableOpacity>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="clipboard-outline" size={60} color="#C8BCAD" />
            <Text style={styles.emptyText}>Bạn chưa có đơn hàng nào.</Text>
            <TouchableOpacity
              style={styles.orderNowBtn}
              onPress={() => navigation.navigate("CustomerMenu")}
            >
              <Text style={styles.orderNowText}>Đặt món ngay thôi</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    backgroundColor: "#721827",
    paddingTop: 56,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: "#721827",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitle: { color: "#FFF", fontSize: 19, fontWeight: "900" },
  headerSub: { color: "#D98A96", marginTop: 4, fontSize: 13, fontWeight: "600" },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.25)",
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  logoutText: { color: "#FFF", fontSize: 12, fontWeight: "800" },
  content: { padding: 14, paddingBottom: 40 },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 24,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#EBE3E4",
    shadowColor: "#721827",
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderIdGroup: { flexDirection: "row", alignItems: "center", gap: 6 },
  id: { fontWeight: "900", color: "#721827", fontSize: 14.5 },
  
  // Status Badge
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 0.5,
    borderColor: "rgba(0,0,0,0.03)",
  },
  statusBadgeDot: { width: 6, height: 6, borderRadius: 3 },
  status: { fontWeight: "800", fontSize: 11.5 },
  
  // Timeline Tracker Styling
  timelineContainer: { marginTop: 16, marginBottom: 12 },
  cancelledTimeline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#FFF2F2",
    borderRadius: 10,
    padding: 8,
  },
  cancelledTimelineText: { color: "#D43939", fontSize: 12.5, fontWeight: "700" },
  timelineRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", width: "100%", paddingHorizontal: 4 },
  timelineStep: { alignItems: "center", gap: 6 },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#E8DFE0",
    alignItems: "center",
    justifyContent: "center",
  },
  timelineDotDone: { backgroundColor: "#1D7A46" },
  timelineDotCurrent: { backgroundColor: "#D98A96" },
  timelineDotInner: { width: 8, height: 8, borderRadius: 4, backgroundColor: "#FFF" },
  timelineStepLabel: { fontSize: 11.5, color: "#8A8A8A", fontWeight: "600" },
  timelineStepLabelDone: { color: "#1D7A46", fontWeight: "700" },
  timelineStepLabelCurrent: { color: "#D98A96", fontWeight: "800" },
  timelineConnector: { flex: 1, height: 2, backgroundColor: "#E8DFE0", marginTop: -15, marginHorizontal: -4 },
  timelineConnectorDone: { backgroundColor: "#1D7A46" },

  divider: { height: 1, backgroundColor: "#F4EDE4", marginVertical: 12 },
  
  detailsRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  detailsCol: { flex: 1, gap: 5, paddingRight: 10 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  time: { color: "#8A8A8A", fontSize: 12, fontWeight: "600" },
  meta: { color: "#5A5A5A", fontSize: 12, fontWeight: "600" },
  
  priceCol: { alignItems: "flex-end" },
  priceLabel: { color: "#8A8A8A", fontSize: 11.5, fontWeight: "600" },
  priceValue: { color: "#1D7A46", fontSize: 16, fontWeight: "900", marginTop: 2 },
  
  noteBox: {
    marginTop: 12,
    backgroundColor: "#FCF9FA",
    borderRadius: 10,
    padding: 8,
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  note: { color: "#7A6855", fontSize: 12, fontStyle: "italic", fontWeight: "600", flex: 1 },
  
  reorderBtn: {
    marginTop: 14,
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
    borderRadius: 16,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: "#FFFFFF",
  },
  reorderText: { color: "#721827", fontWeight: "800", fontSize: 13 },
  
  emptyWrap: { alignItems: "center", paddingVertical: 80, gap: 14 },
  emptyText: { color: "#8A8A8A", fontWeight: "700", fontSize: 14 },
  orderNowBtn: {
    backgroundColor: "#FCF9FA",
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 16,
    marginTop: 6,
  },
  orderNowText: { color: "#721827", fontWeight: "800", fontSize: 13.5 },
});

