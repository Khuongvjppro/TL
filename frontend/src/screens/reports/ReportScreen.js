import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Platform,
} from "react-native";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchDailyReport,
  fetchMonthlyReport,
  fetchRangeReport,
  fetchYearlyReport,
} from "../../store/reportSlice";
import { logoutUser } from "../../store/authSlice";
import { Ionicons } from "@expo/vector-icons";
import { getDisplayName, getRoleLabel } from "../../utils/userDisplay";

const tabOptions = [
  { key: "DAILY", label: "Theo ngày" },
  { key: "MONTHLY", label: "Theo tháng" },
  { key: "YEARLY", label: "Theo năm" },
  { key: "RANGE", label: "Theo khoảng" },
];

const formatCurrency = (value) => Number(value || 0).toLocaleString();

export default function ReportScreen({ navigation }) {
  const dispatch = useDispatch();
  const { daily, monthly, yearly, range, loading } = useSelector(
    (state) => state.reports,
  );
  const user = useSelector((state) => state.auth.user);
  const [activeTab, setActiveTab] = useState("DAILY");
  const [rangeStart, setRangeStart] = useState("");
  const [rangeEnd, setRangeEnd] = useState("");

  useEffect(() => {
    if (navigation) {
      navigation.setOptions({
        headerShown: false,
      });
    }
  }, [navigation]);

  useEffect(() => {
    dispatch(fetchDailyReport());
    dispatch(fetchMonthlyReport());
    dispatch(fetchYearlyReport());
  }, [dispatch]);

  const report = useMemo(() => {
    if (activeTab === "DAILY") return daily;
    if (activeTab === "MONTHLY") return monthly;
    if (activeTab === "YEARLY") return yearly;
    return range;
  }, [activeTab, daily, monthly, yearly, range]);

  const completionRate = useMemo(() => {
    if (!report || !report.totalOrders) return 0;
    const rate = (report.completedOrders / report.totalOrders) * 100;
    return Math.min(100, Math.round(rate));
  }, [report]);

  const topItemsByRevenue = useMemo(
    () => report?.topItemsByRevenue || [],
    [report],
  );
  const topItemsByQuantity = useMemo(
    () => report?.topItemsByQuantity || [],
    [report],
  );
  const topRevenueTotal = useMemo(() => {
    if (!topItemsByRevenue.length) return 0;
    return topItemsByRevenue.reduce(
      (sum, item) => sum + Number(item.totalRevenue || 0),
      0,
    );
  }, [topItemsByRevenue]);

  const handleApplyRange = () => {
    dispatch(
      fetchRangeReport({
        startDate: rangeStart.trim() || null,
        endDate: rangeEnd.trim() || null,
      }),
    );
  };

  if (loading && !report) {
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
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={18} color="#fff" />
          <Text style={styles.logoutText}>Thoát</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>

      <View style={styles.tabRow}>
        {tabOptions.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[styles.tab, activeTab === tab.key && styles.tabActive]}
            onPress={() => setActiveTab(tab.key)}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === tab.key && styles.tabTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === "RANGE" && (
        <View style={styles.rangeCard}>
          <View style={styles.rangeRow}>
            <View style={styles.rangeField}>
              <Text style={styles.rangeLabel}>Từ ngày</Text>
              <TextInput
                style={styles.rangeInput}
                value={rangeStart}
                onChangeText={setRangeStart}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#8A8A8A"
              />
            </View>
            <View style={styles.rangeField}>
              <Text style={styles.rangeLabel}>Đến ngày</Text>
              <TextInput
                style={styles.rangeInput}
                value={rangeEnd}
                onChangeText={setRangeEnd}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#8A8A8A"
              />
            </View>
          </View>
          <TouchableOpacity style={styles.rangeBtn} onPress={handleApplyRange}>
            <Text style={styles.rangeBtnText}>Áp dụng</Text>
          </TouchableOpacity>
        </View>
      )}

      {report ? (
        <>
          <View style={styles.periodRow}>
            <Text style={styles.periodLabel}>Kỳ báo cáo</Text>
            <Text style={styles.periodValue}>{report.periodLabel}</Text>
          </View>

          <View style={styles.revenueCard}>
            <Text style={styles.revenueLabel}>Tổng doanh thu</Text>
            <Text style={styles.revenueValue}>
              {formatCurrency(report.totalRevenue)}đ
            </Text>
            <View style={styles.revenueMeta}>
              <Text style={styles.revenueMetaText}>
                Tổng đơn: {report.totalOrders}
              </Text>
              <Text style={styles.revenueMetaText}>
                Hoàn thành: {report.completedOrders}
              </Text>
            </View>
          </View>

          <View style={styles.performanceCard}>
            <View style={styles.performanceHeader}>
              <Text style={styles.performanceTitle}>Hiệu suất hoàn thành</Text>
              <Text style={styles.performanceValue}>{completionRate}%</Text>
            </View>
            <View style={styles.progressTrack}>
              <View
                style={[styles.progressFill, { width: `${completionRate}%` }]}
              />
            </View>
            <Text style={styles.performanceHint}>
              Tỷ lệ hoàn thành dựa trên số đơn trong kỳ.
            </Text>
          </View>
          <View style={styles.statGrid}>
            <View style={[styles.statCard, styles.statCardBlue]}>
              <Text style={styles.statLabel}>Đang xử lý</Text>
              <Text style={styles.statValue}>{report.processingOrders}</Text>
            </View>
            <View style={[styles.statCard, styles.statCardAmber]}>
              <Text style={styles.statLabel}>Chờ xử lý</Text>
              <Text style={styles.statValue}>{report.pendingOrders}</Text>
            </View>
            <View style={[styles.statCard, styles.statCardGreen]}>
              <Text style={styles.statLabel}>Hoàn thành</Text>
              <Text style={styles.statValue}>{report.completedOrders}</Text>
            </View>
            <View style={[styles.statCard, styles.statCardRed]}>
              <Text style={styles.statLabel}>Đã hủy</Text>
              <Text style={styles.statValue}>{report.cancelledOrders}</Text>
            </View>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Top món theo doanh thu</Text>
              <Text style={styles.cardHint}>Top 5</Text>
            </View>
            {topItemsByRevenue.length === 0 ? (
              <Text style={styles.emptyText}>Chưa có dữ liệu top món.</Text>
            ) : (
              topItemsByRevenue.map((item, idx) => {
                const itemRevenue = Number(item.totalRevenue || 0);
                const share = topRevenueTotal
                  ? Math.round((itemRevenue / topRevenueTotal) * 100)
                  : 0;
                return (
                  <View
                    key={`${item.productId}-${idx}`}
                    style={styles.topItemRow}
                  >
                    <View style={styles.rankBadge}>
                      <Text style={styles.rankText}>{idx + 1}</Text>
                    </View>
                    <View style={styles.topItemInfo}>
                      <View style={styles.topItemHeader}>
                        <Text style={styles.topItemName}>
                          {item.productName}
                        </Text>
                        <Text style={styles.topItemShare}>{share}%</Text>
                      </View>
                      <View style={styles.topItemMetaRow}>
                        <Text style={styles.topItemMeta}>
                          SL: {item.totalQuantity}
                        </Text>
                        <Text style={styles.topItemMeta}>
                          DT: {formatCurrency(itemRevenue)}đ
                        </Text>
                      </View>
                      <View style={styles.topItemBarTrack}>
                        <View
                          style={[
                            styles.topItemBarFill,
                            { width: `${share}%` },
                          ]}
                        />
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Top món theo số lượng</Text>
              <Text style={styles.cardHint}>Top 5</Text>
            </View>
            {topItemsByQuantity.length === 0 ? (
              <Text style={styles.emptyText}>Chưa có dữ liệu top món.</Text>
            ) : (
              topItemsByQuantity.map((item, idx) => (
                <View
                  key={`${item.productId}-${idx}`}
                  style={styles.topItemRow}
                >
                  <View style={styles.rankBadge}>
                    <Text style={styles.rankText}>{idx + 1}</Text>
                  </View>
                  <View style={styles.topItemInfo}>
                    <View style={styles.topItemHeader}>
                      <Text style={styles.topItemName}>{item.productName}</Text>
                      <Text style={styles.topItemShare}>
                        {item.totalQuantity} món
                      </Text>
                    </View>
                    <View style={styles.topItemMetaRow}>
                      <Text style={styles.topItemMeta}>
                        DT: {formatCurrency(item.totalRevenue)}đ
                      </Text>
                    </View>
                  </View>
                </View>
              ))
            )}
          </View>
        </>
      ) : (
        <View style={styles.card}>
          <Text style={styles.emptyText}>Không có dữ liệu báo cáo.</Text>
        </View>
      )}
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAF8F9" },
  scrollView: { flex: 1 },
  content: { padding: 16, paddingBottom: 28 },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },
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
  headerSubtitle: { color: "#F6DFE3", marginTop: 4, fontSize: 12 },
  headerBadge: {
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  headerBadgeText: { color: "#fff", fontWeight: "700", fontSize: 11 },
  tabRow: {
    flexDirection: "row",
    gap: 10,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 6,
    marginBottom: 14,
  },
  tab: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  tabActive: { backgroundColor: "#8C1D31" },
  tabText: { color: "#721827", fontWeight: "600" },
  tabTextActive: { color: "#fff" },
  rangeCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    elevation: 2,
  },
  rangeRow: { flexDirection: "row", gap: 10 },
  rangeField: { flex: 1 },
  rangeLabel: { fontSize: 12, color: "#802837", marginBottom: 6 },
  rangeInput: {
    backgroundColor: "#FFFFFF",
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
  },
  rangeBtn: {
    marginTop: 10,
    backgroundColor: "#8C1D31",
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: "center",
  },
  rangeBtnText: { color: "#fff", fontWeight: "700" },
  periodRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  periodLabel: { color: "#8A3D4B", fontWeight: "600" },
  periodValue: { color: "#721827", fontWeight: "700" },
  revenueCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    elevation: 2,
  },
  revenueLabel: { color: "#8A3D4B", fontWeight: "600" },
  revenueValue: {
    marginTop: 8,
    fontSize: 24,
    fontWeight: "bold",
    color: "#8C1D31",
  },
  revenueMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  revenueMetaText: { color: "#8A3D4B", fontSize: 12 },
  performanceCard: {
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 16,
    marginTop: 12,
    elevation: 2,
  },
  performanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  performanceTitle: { color: "#721827", fontWeight: "700" },
  performanceValue: { color: "#8C1D31", fontWeight: "bold", fontSize: 16 },
  progressTrack: {
    height: 10,
    backgroundColor: "#F1E1CC",
    borderRadius: 999,
    marginTop: 12,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#2E9B4B",
    borderRadius: 999,
  },
  performanceHint: { marginTop: 8, color: "#8A3D4B", fontSize: 12 },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 12,
  },
  statCard: {
    width: "48%",
    borderRadius: 12,
    padding: 12,
    backgroundColor: "#fff",
  },
  statLabel: { color: "#4A3B2B", fontSize: 12, fontWeight: "600" },
  statValue: { marginTop: 6, fontSize: 18, fontWeight: "bold" },
  statCardBlue: { borderLeftWidth: 4, borderLeftColor: "#2E6BE6" },
  statCardAmber: { borderLeftWidth: 4, borderLeftColor: "#F4A340" },
  statCardGreen: { borderLeftWidth: 4, borderLeftColor: "#2E9B4B" },
  statCardRed: { borderLeftWidth: 4, borderLeftColor: "#D9534F" },
  card: {
    marginTop: 12,
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 14,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  cardTitle: { fontSize: 16, fontWeight: "bold", color: "#333" },
  cardHint: { color: "#8C1D31", fontWeight: "600", fontSize: 12 },
  emptyText: { color: "#666" },
  topItemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  rankText: { color: "#8C1D31", fontWeight: "700" },
  topItemInfo: { flex: 1 },
  topItemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  topItemName: { fontWeight: "600", color: "#333", flex: 1 },
  topItemShare: { color: "#8C1D31", fontWeight: "700", marginLeft: 10 },
  topItemMetaRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  topItemMeta: { color: "#666", fontSize: 12 },
  topItemBarTrack: {
    height: 8,
    backgroundColor: "#F1E1CC",
    borderRadius: 999,
    overflow: "hidden",
    marginTop: 8,
  },
  topItemBarFill: {
    height: "100%",
    backgroundColor: "#8C1D31",
    borderRadius: 999,
  },
});
