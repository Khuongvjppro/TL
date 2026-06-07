import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Platform,
} from "react-native";
import { useSelector, useDispatch } from "react-redux";
import { logoutUser } from "../../store/authSlice";
import { fetchProducts } from "../../store/productSlice";
import { fetchTables } from "../../store/tableSlice";
import { fetchDailyReport, fetchMonthlyReport, fetchYearlyReport } from "../../store/reportSlice";
import { Ionicons } from "@expo/vector-icons";
import {
  getDisplayName,
  getRoleKey,
  getRoleLabel,
} from "../../utils/userDisplay";

export default function DashboardScreen({ navigation }) {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const products = useSelector((state) => state.products.list);
  const tables = useSelector((state) => state.tables.list);
  const { daily, monthly, yearly } = useSelector((state) => state.reports);
  const [activePeriod, setActivePeriod] = useState("DAILY");

  useEffect(() => {
    dispatch(fetchProducts());
    dispatch(fetchTables());
    dispatch(fetchDailyReport());
    dispatch(fetchMonthlyReport());
    dispatch(fetchYearlyReport());
  }, [dispatch]);

  const report =
    activePeriod === "DAILY"
      ? daily
      : activePeriod === "MONTHLY"
      ? monthly
      : yearly;
  const completedRevenue = report?.totalRevenue || 0;
  const totalOrders = report?.totalOrders || 0;
  const completedOrders = report?.completedOrders || 0;
  const cancelledOrders = report?.cancelledOrders || 0;

  const occupiedTables = tables.filter((t) => t.status === "OCCUPIED").length;
  const roleKey = getRoleKey(user?.role);
  const isManagerOrAdmin = roleKey === "ADMIN" || roleKey === "MANAGER";
  const completionRate = totalOrders
    ? Math.round((completedOrders / totalOrders) * 100)
    : 0;

  const topItems = report?.topItemsByRevenue || [];

  const stats = [
    { label: "Tổng sản phẩm", value: products.length, color: "#8C1D31", icon: "cafe-outline" },
    { label: "Tổng đơn", value: totalOrders, color: "#2C5CC5", icon: "receipt-outline" },
    { label: "Hoàn thành", value: completedOrders, color: "#1E8E3E", icon: "checkmark-circle-outline" },
    { label: "Bàn đang dùng", value: occupiedTables, color: "#CC6A00", icon: "grid-outline" },
  ];

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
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
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={18} color="#fff" />
          <Text style={styles.logoutText}>Thoát</Text>
        </TouchableOpacity>
      </View>

      {/* Period Selection and Title */}
      <View style={styles.sectionHeaderRow}>
        <Text style={styles.sectionTitle}>
          {activePeriod === "DAILY"
            ? "Tổng quan hôm nay"
            : activePeriod === "MONTHLY"
            ? "Tổng quan tháng này"
            : "Tổng quan năm nay"}
        </Text>
        <View style={styles.periodRow}>
          {["DAILY", "MONTHLY", "YEARLY"].map((key) => {
            const isActive = activePeriod === key;
            return (
              <TouchableOpacity
                key={key}
                style={[
                  styles.periodChip,
                  isActive && styles.periodChipActive,
                ]}
                onPress={() => setActivePeriod(key)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.periodChipText,
                    isActive && styles.periodChipTextActive,
                  ]}
                >
                  {key === "DAILY" ? "Ngày" : key === "MONTHLY" ? "Tháng" : "Năm"}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Revenue Hero Card */}
      <View style={styles.revenueCard}>
        <View style={styles.revenueHeader}>
          <View>
            <Text style={styles.revenueLabel}>Tổng doanh thu</Text>
            <Text style={styles.revenueValue}>
              {completedRevenue.toLocaleString()}đ
            </Text>
          </View>
          <View style={styles.revenueIconContainer}>
            <Ionicons name="cash-outline" size={26} color="#8C1D31" />
          </View>
        </View>

        <View style={styles.revenueDivider} />

        <View style={styles.kpiRow}>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiLabel}>Tỷ lệ hoàn thành</Text>
            <Text style={styles.kpiValue}>{completionRate}%</Text>
            <View style={styles.progressBarContainer}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: `${Math.min(completionRate, 100)}%` },
                ]}
              />
            </View>
          </View>
          <View style={styles.kpiVerticalDivider} />
          <View style={styles.kpiItem}>
            <Text style={styles.kpiLabel}>Đơn hàng đã hủy</Text>
            <Text style={[styles.kpiValue, { color: cancelledOrders > 0 ? "#D43939" : "#2E2E2E" }]}>
              {cancelledOrders} đơn
            </Text>
            <Text style={styles.kpiSubLabel}>Cần chú ý tối ưu</Text>
          </View>
        </View>
      </View>

      {/* Remaining Stats 2x2 Grid */}
      <View style={styles.statsGrid}>
        {stats.map((s, i) => (
          <View key={i} style={styles.statCard}>
            <View style={styles.statIconRow}>
              <View style={[styles.statIconContainer, { backgroundColor: `${s.color}15`, borderColor: `${s.color}35` }]}>
                <Ionicons name={s.icon} size={18} color={s.color} />
              </View>
            </View>
            <Text style={styles.statValue}>
              {s.value}
            </Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Top Card: rankings */}
      <View style={styles.topCard}>
        <View style={styles.topHeaderRow}>
          <Text style={styles.topTitle}>Top món theo doanh thu</Text>
          <Ionicons name="trending-up-outline" size={18} color="#721827" />
        </View>
        
        {topItems.length === 0 ? (
          <Text style={styles.chartEmpty}>Chưa có dữ liệu top món.</Text>
        ) : (
          <View style={styles.topList}>
            {topItems.map((item, idx) => {
              const isTop3 = idx < 3;
              const rankColors = ["#FFD700", "#C0C0C0", "#CD7F32"]; // Gold, Silver, Bronze
              const badgeBg = isTop3 ? rankColors[idx] : "#F0EAEB";
              const badgeText = isTop3 ? "#FFF" : "#721827";

              return (
                <View key={`${item.productId}-${idx}`} style={[styles.topRow, idx === topItems.length - 1 && styles.noBorder]}>
                  <View style={[styles.topRankBadge, { backgroundColor: badgeBg }]}>
                    <Text style={[styles.topRankText, { color: badgeText }]}>{idx + 1}</Text>
                  </View>
                  <View style={styles.topItemIcon}>
                    <Ionicons name="cafe-outline" size={15} color="#8C1D31" />
                  </View>
                  <View style={styles.topInfo}>
                    <Text style={styles.topName}>{item.productName}</Text>
                    <Text style={styles.topMeta}>
                      {Number(item.totalRevenue || 0).toLocaleString()}đ
                    </Text>
                  </View>
                  <View style={styles.topQtyContainer}>
                    <Text style={styles.topQty}>x{item.totalQuantity}</Text>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {/* Quick Actions */}
      <Text style={styles.quickActionTitle}>Thao tác nhanh</Text>
      <View style={styles.quickActions}>
        <TouchableOpacity
          style={styles.actionCard}
          onPress={() =>
            navigation.navigate("Orders", { screen: "CreateOrder" })
          }
          activeOpacity={0.8}
        >
          <View style={styles.actionIconWrapper}>
            <Ionicons name="add-circle-outline" size={24} color="#8C1D31" />
          </View>
          <Text style={styles.actionText}>Tạo đơn mới</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate("Orders")}
          activeOpacity={0.8}
        >
          <View style={styles.actionIconWrapper}>
            <Ionicons name="receipt-outline" size={24} color="#8C1D31" />
          </View>
          <Text style={styles.actionText}>Xem đơn hàng</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate("Tables")}
          activeOpacity={0.8}
        >
          <View style={styles.actionIconWrapper}>
            <Ionicons name="grid-outline" size={24} color="#8C1D31" />
          </View>
          <Text style={styles.actionText}>Quản lý bàn</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionCard}
          onPress={() => navigation.navigate("Products")}
          activeOpacity={0.8}
        >
          <View style={styles.actionIconWrapper}>
            <Ionicons name="cafe-outline" size={24} color="#8C1D31" />
          </View>
          <Text style={styles.actionText}>
            {isManagerOrAdmin ? "Quản lý thực đơn" : "Xem thực đơn"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAF8F9" },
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
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#721827",
  },
  periodRow: {
    flexDirection: "row",
    backgroundColor: "#F0EAEB",
    borderRadius: 20,
    padding: 2,
    borderWidth: 1,
    borderColor: "#EBE3E4",
  },
  periodChip: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 18,
    backgroundColor: "transparent",
  },
  periodChipActive: {
    backgroundColor: "#8C1D31",
  },
  periodChipText: {
    fontSize: 12,
    color: "#8C1D31",
    fontWeight: "600",
  },
  periodChipTextActive: {
    color: "#FFF",
    fontWeight: "bold",
  },
  revenueCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: "#EBE3E4",
    shadowColor: "#721827",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
    marginBottom: 10,
  },
  revenueHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  revenueLabel: {
    fontSize: 12.5,
    color: "#8A8A8A",
    fontWeight: "600",
  },
  revenueValue: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#8C1D31",
    marginTop: 4,
  },
  revenueIconContainer: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FCF6F7",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#F5D6DC",
  },
  revenueDivider: {
    height: 1,
    backgroundColor: "#F4EFF0",
    marginVertical: 14,
  },
  kpiRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  kpiItem: {
    flex: 1,
  },
  kpiVerticalDivider: {
    width: 1,
    backgroundColor: "#F4EFF0",
    marginHorizontal: 16,
  },
  kpiLabel: {
    fontSize: 11.5,
    color: "#8A8A8A",
    fontWeight: "600",
  },
  kpiValue: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#2E2E2E",
    marginTop: 4,
  },
  kpiSubLabel: {
    fontSize: 10,
    color: "#8A8A8A",
    marginTop: 2,
  },
  progressBarContainer: {
    height: 5,
    backgroundColor: "#F0EAEB",
    borderRadius: 3,
    marginTop: 6,
    overflow: "hidden",
  },
  progressBarFill: {
    height: "100%",
    backgroundColor: "#1E8E3E",
    borderRadius: 3,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  statCard: {
    width: "45%",
    backgroundColor: "#fff",
    marginHorizontal: "2.5%",
    marginVertical: 6,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1.5,
    borderColor: "#EBE3E4",
    shadowColor: "#721827",
    shadowOpacity: 0.02,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  statIconRow: {
    flexDirection: "row",
    marginBottom: 8,
  },
  statIconContainer: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  statValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#2E2E2E",
  },
  statLabel: {
    fontSize: 11.5,
    color: "#8A8A8A",
    fontWeight: "600",
    marginTop: 2,
  },
  topCard: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginVertical: 10,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: "#EBE3E4",
    shadowColor: "#721827",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  topHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  topTitle: { fontSize: 14.5, fontWeight: "bold", color: "#721827" },
  chartEmpty: { color: "#8A8A8A", fontSize: 13, textAlign: "center", marginVertical: 10 },
  topList: {
    marginTop: 4,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#F4EFF0",
  },
  noBorder: {
    borderBottomWidth: 0,
  },
  topRankBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  topRankText: {
    fontSize: 11,
    fontWeight: "bold",
  },
  topItemIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#FCF6F7",
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 10,
  },
  topInfo: { flex: 1, marginLeft: 10 },
  topName: { fontSize: 13.5, fontWeight: "600", color: "#2E2E2E" },
  topMeta: { color: "#8A8A8A", fontSize: 11, marginTop: 1 },
  topQtyContainer: {
    backgroundColor: "#FCF6F7",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  topQty: { color: "#8C1D31", fontWeight: "bold", fontSize: 12 },
  quickActionTitle: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#721827",
    marginHorizontal: 16,
    marginTop: 18,
    marginBottom: 10,
  },
  quickActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 10,
    marginBottom: 30,
  },
  actionCard: {
    width: "45%",
    backgroundColor: "#fff",
    marginHorizontal: "2.5%",
    marginVertical: 6,
    borderRadius: 18,
    padding: 16,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#EBE3E4",
    shadowColor: "#721827",
    shadowOpacity: 0.03,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  actionIconWrapper: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FCF6F7",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#F5D6DC",
    marginBottom: 10,
  },
  actionText: {
    fontSize: 12.5,
    color: "#2E2E2E",
    fontWeight: "600",
    textAlign: "center",
  },
});

