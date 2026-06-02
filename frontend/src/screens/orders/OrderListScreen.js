import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  Platform,
} from "react-native";
import { useSelector, useDispatch } from "react-redux";
import { fetchOrders } from "../../store/orderSlice";
import { logoutUser } from "../../store/authSlice";
import { Ionicons } from "@expo/vector-icons";
import {
  getDisplayName,
  getRoleLabel,
  getSafeText,
} from "../../utils/userDisplay";

const STATUS_COLOR = {
  PENDING: { bg: "#FFF3E0", text: "#E65100", border: "#FFE0B2", stripe: "#FF9800" },
  PROCESSING: { bg: "#E3F2FD", text: "#0D47A1", border: "#BBDEFB", stripe: "#2196F3" },
  COMPLETED: { bg: "#E8F5E9", text: "#1B5E20", border: "#C8E6C9", stripe: "#4CAF50" },
  CANCELLED: { bg: "#FFEBEE", text: "#B71C1C", border: "#FFCDD2", stripe: "#F44336" },
};

const STATUS_LABEL = {
  PENDING: "Chờ xử lý",
  PROCESSING: "Đang pha",
  COMPLETED: "Hoàn thành",
  CANCELLED: "Đã hủy",
};

const getStatusStats = (list) =>
  (list || []).reduce(
    (acc, order) => {
      if (acc[order.status] !== undefined) {
        acc[order.status] += 1;
      }
      return acc;
    },
    { PENDING: 0, PROCESSING: 0, COMPLETED: 0, CANCELLED: 0 },
  );

export default function OrderListScreen({ navigation }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const { list: orders, loading } = useSelector((state) => state.orders);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState(null);

  const stats = useMemo(() => getStatusStats(orders), [orders]);

  useEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  useEffect(() => {
    dispatch(fetchOrders());
  }, [dispatch]);

  const filteredOrders = useMemo(() => {
    let list = orders || [];

    // Filter by status
    if (statusFilter) {
      list = list.filter((o) => o.status === statusFilter);
    }

    // Filter by search query (Order ID, table, or creator)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (o) =>
          o.id.toString().includes(q) ||
          (o.tableName || "").toLowerCase().includes(q) ||
          (o.createdBy || "").toLowerCase().includes(q) ||
          (o.items || []).some((i) => (i.productName || "").toLowerCase().includes(q))
      );
    }

    return list;
  }, [orders, statusFilter, searchQuery]);

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#8C1D31" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Sleek Premium Header */}
      <View style={styles.headerTop}>
        <View style={styles.headerGlow} />
        <View style={styles.headerOrbLeft} />
        <View style={styles.headerOrbRight} />

        <View style={styles.userInfoRow}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarLetter}>
              {getDisplayName(user).charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={styles.userTextCol}>
            <Text style={styles.greeting} numberOfLines={1}>
              {getDisplayName(user)}
            </Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{getRoleLabel(user?.role)}</Text>
            </View>
          </View>
        </View>

        <TouchableOpacity
          onPress={() => dispatch(logoutUser())}
          style={styles.logoutBtn}
        >
          <Ionicons name="log-out-outline" size={18} color="#fff" />
          <Text style={styles.logoutText}>Thoát</Text>
        </TouchableOpacity>
      </View>

      {/* Floating Action Bar */}
      <View style={styles.toolbar}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={16} color="#8A8A8A" />
          <TextInput
            placeholder="Tìm mã đơn, bàn, món nước..."
            placeholderTextColor="#8A8A8A"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={styles.searchInput}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons name="close-circle" size={16} color="#8A8A8A" />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => navigation.navigate("CreateOrder")}
        >
          <Ionicons name="add" size={18} color="#fff" />
          <Text style={styles.addBtnText}>Đơn mới</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.refreshBtn}
          onPress={() => dispatch(fetchOrders())}
        >
          <Ionicons name="sync" size={16} color="#8C1D31" />
        </TouchableOpacity>
      </View>

      {/* Interactive Metric Stats Row */}
      <View style={styles.statsRow}>
        {[
          { key: "PENDING", label: "Chờ xử lý", count: stats.PENDING, icon: "hourglass-outline", color: "#FF9800" },
          { key: "PROCESSING", label: "Đang pha", count: stats.PROCESSING, icon: "cafe-outline", color: "#2196F3" },
          { key: "COMPLETED", label: "Hoàn thành", count: stats.COMPLETED, icon: "checkmark-circle-outline", color: "#4CAF50" },
          { key: "CANCELLED", label: "Đã hủy", count: stats.CANCELLED, icon: "close-circle-outline", color: "#F44336" },
        ].map((item) => {
          const isActive = statusFilter === item.key;
          return (
            <TouchableOpacity
              key={item.key}
              activeOpacity={0.8}
              onPress={() => setStatusFilter(isActive ? null : item.key)}
              style={[
                styles.statChip,
                { borderLeftColor: item.color },
                isActive && styles.statChipActive,
                isActive && { shadowColor: item.color }
              ]}
            >
              <View style={styles.statHeader}>
                <Ionicons name={item.icon} size={14} color={item.color} />
                {isActive && (
                  <View style={[styles.activeDot, { backgroundColor: item.color }]} />
                )}
              </View>
              <Text style={styles.statLabel} numberOfLines={1}>{item.label}</Text>
              <Text style={[styles.statValue, { color: item.color }]}>{item.count}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Filter Info Banner */}
      {statusFilter && (
        <View style={styles.filterBanner}>
          <Text style={styles.filterBannerText}>
            Đang lọc trạng thái:{" "}
            <Text style={styles.filterHighlight}>
              {STATUS_LABEL[statusFilter]}
            </Text>
          </Text>
          <TouchableOpacity
            style={styles.clearFilterBtn}
            onPress={() => setStatusFilter(null)}
          >
            <Text style={styles.clearFilterText}>Bỏ lọc</Text>
            <Ionicons name="close-circle-outline" size={14} color="#8C1D31" />
          </TouchableOpacity>
        </View>
      )}

      {/* Modern Order Cards List */}
      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const theme = STATUS_COLOR[item.status] || STATUS_COLOR.PENDING;

          // Generate items preview list
          const activeItems = (item.items || []).filter((i) => i.status !== "CANCELLED");
          const itemsPreview = activeItems
            .map((i) => `${i.productName} (x${i.quantity})`)
            .join(", ");

          return (
            <TouchableOpacity
              activeOpacity={0.9}
              style={styles.card}
              onPress={() =>
                navigation.navigate("OrderDetail", { orderId: item.id })
              }
            >
              <View
                style={[
                  styles.statusStripe,
                  { backgroundColor: theme.stripe },
                ]}
              />
              <View style={styles.cardBody}>
                {/* Header Row */}
                <View style={styles.cardHeaderRow}>
                  <View style={styles.orderIdBlock}>
                    <Text style={styles.orderIdText}>Mã đơn #{item.id}</Text>
                    <Text style={styles.orderTimeText}>
                      {new Date(item.createdAt).toLocaleTimeString("vi-VN", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: theme.bg, borderColor: theme.border },
                    ]}
                  >
                    <Text style={[styles.statusText, { color: theme.text }]}>
                      {STATUS_LABEL[item.status]}
                    </Text>
                  </View>
                </View>

                {/* Items Preview Row */}
                {!!itemsPreview && (
                  <View style={styles.previewBox}>
                    <Ionicons name="cafe-outline" size={14} color="#8A8A8A" style={styles.previewIcon} />
                    <Text style={styles.previewText} numberOfLines={2}>
                      {itemsPreview}
                    </Text>
                  </View>
                )}

                {/* Metadata Row */}
                <View style={styles.metaRow}>
                  <View style={styles.metaBlock}>
                    <Ionicons name="person-outline" size={13} color="#8A8A8A" />
                    <Text style={styles.metaValue} numberOfLines={1}>
                      {item.createdBy}
                    </Text>
                  </View>
                  <View style={styles.metaBlock}>
                    <Ionicons name="grid-outline" size={13} color="#8A8A8A" />
                    <Text style={styles.metaValue} numberOfLines={1}>
                      {item.tableName || "Mang đi / Online"}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardSeparator} />

                {/* Bottom Row */}
                <View style={styles.cardFooterRow}>
                  <View style={styles.priceContainer}>
                    <Text style={styles.totalLabelText}>Tổng tiền</Text>
                    <Text style={styles.totalPriceText}>
                      {item.totalAmount?.toLocaleString()}đ
                    </Text>
                  </View>
                  <View style={styles.actionPrompt}>
                    <Text style={styles.actionPromptText}>Xem chi tiết</Text>
                    <Ionicons name="chevron-forward" size={14} color="#8C1D31" />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="receipt-outline" size={48} color="#C0C0C0" />
            <Text style={styles.emptyText}>Chưa có đơn hàng nào phù hợp.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAF8F9" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#FAF8F9" },
  headerTop: {
    backgroundColor: "#721827",
    paddingHorizontal: 20,
    paddingVertical: 18,
    paddingTop: Platform.OS === "ios" ? 56 : 36,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    overflow: "hidden",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: "#721827",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  headerGlow: {
    position: "absolute",
    right: -40,
    top: -30,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  headerOrbLeft: {
    position: "absolute",
    left: -40,
    bottom: -50,
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "rgba(255,255,255,0.04)",
  },
  headerOrbRight: {
    position: "absolute",
    right: 40,
    bottom: -60,
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  userInfoRow: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
  avatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#EBE3E4",
  },
  avatarLetter: { color: "#721827", fontWeight: "900", fontSize: 16 },
  userTextCol: { flex: 1 },
  greeting: { fontSize: 16, fontWeight: "900", color: "#fff" },
  roleBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 3,
  },
  roleText: { fontSize: 10.5, color: "#F5D6DC", fontWeight: "700" },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(255,255,255,0.15)",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.1)",
  },
  logoutText: { color: "#fff", fontSize: 12, fontWeight: "800" },

  toolbar: {
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 16,
    alignItems: "center",
  },
  searchBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingHorizontal: 12,
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13,
    color: "#2E2E2E",
    fontWeight: "600",
    marginLeft: 6,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#8C1D31",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: "#8C1D31",
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  addBtnText: { color: "#fff", fontWeight: "900", fontSize: 13.5 },
  refreshBtn: {
    width: 42,
    height: 42,
    backgroundColor: "#FAF0F1",
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
  },

  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    marginTop: 14,
    gap: 8,
  },
  statChip: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 10,
    borderLeftWidth: 4.5,
    borderColor: "#E8DFE0",
    shadowColor: "#721827",
    shadowOpacity: 0.03,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  statChipActive: {
    backgroundColor: "#FFF9FA",
    borderWidth: 1,
    borderColor: "#EBE3E4",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  statHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  activeDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  statLabel: { color: "#8A8A8A", fontSize: 10.5, fontWeight: "700" },
  statValue: { marginTop: 4, fontSize: 16, fontWeight: "900" },

  filterBanner: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FDF0F2",
    marginHorizontal: 16,
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#FAD0D6",
  },
  filterBannerText: { fontSize: 12, color: "#721827", fontWeight: "700" },
  filterHighlight: { color: "#8C1D31", fontWeight: "900" },
  clearFilterBtn: { flexDirection: "row", alignItems: "center", gap: 3 },
  clearFilterText: { fontSize: 11.5, color: "#8C1D31", fontWeight: "800" },

  listContent: { padding: 16, paddingBottom: 40 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 18,
    marginBottom: 12,
    shadowColor: "#721827",
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#EBE3E4",
  },
  statusStripe: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    width: 5.5,
  },
  cardBody: { padding: 14, paddingLeft: 18 },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  orderIdBlock: { flex: 1 },
  orderIdText: { fontSize: 15, fontWeight: "900", color: "#2E2E2E" },
  orderTimeText: { fontSize: 11.5, color: "#8A8A8A", fontWeight: "600", marginTop: 2 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 12,
    borderWidth: 1,
  },
  statusText: { fontSize: 11.5, fontWeight: "800" },

  previewBox: {
    flexDirection: "row",
    backgroundColor: "#FCF9FA",
    borderRadius: 12,
    padding: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: "#EBE3E4",
    alignItems: "flex-start",
  },
  previewIcon: { marginTop: 1, marginRight: 6 },
  previewText: { fontSize: 12.5, color: "#555", fontWeight: "600", flex: 1, lineHeight: 17 },

  metaRow: {
    flexDirection: "row",
    marginTop: 12,
    gap: 20,
  },
  metaBlock: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  metaValue: { color: "#555", fontSize: 12.5, fontWeight: "700" },

  cardSeparator: {
    height: 1,
    backgroundColor: "#F2E6E8",
    marginVertical: 12,
  },
  cardFooterRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  priceContainer: { flexDirection: "column" },
  totalLabelText: { fontSize: 10.5, color: "#8A8A8A", fontWeight: "700" },
  totalPriceText: { fontSize: 16, color: "#1D7A46", fontWeight: "900", marginTop: 2 },
  actionPrompt: { flexDirection: "row", alignItems: "center", gap: 3 },
  actionPromptText: { fontSize: 12, color: "#8C1D31", fontWeight: "800" },

  emptyWrap: { padding: 40, alignItems: "center", gap: 10 },
  emptyText: { color: "#8A8A8A", fontWeight: "700", fontSize: 13.5 },
});
