import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
} from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { changeTableStatus, fetchTables } from "../../store/tableSlice";
import { logoutUser } from "../../store/authSlice";
import {
  getDisplayName,
  getRoleKey,
  getRoleLabel,
} from "../../utils/userDisplay";
import { Ionicons } from "@expo/vector-icons";

const STATUS_STYLES = {
  EMPTY: { bg: "#EBFBF0", text: "#1E8E3E", label: "Trống", icon: "checkmark-circle-outline" },
  OCCUPIED: { bg: "#FDF0F2", text: "#8C1D31", label: "Đang dùng", icon: "cafe-outline" },
  RESERVED: { bg: "#EAF2FF", text: "#1A73E8", label: "Đã đặt", icon: "calendar-outline" },
  CLEANING: { bg: "#F5F5F5", text: "#666666", label: "Đang dọn", icon: "sync-outline" },
};

const formatTableName = (value) => {
  const text = String(value || "").trim();
  if (!text) return "Bàn";
  return text.replace(/^Ban\b/i, "Bàn");
};

export default function TableManagementScreen({ navigation }) {
  const dispatch = useDispatch();
  const { list: tables, loading } = useSelector((state) => state.tables);
  const user = useSelector((state) => state.auth.user);
  const role = getRoleKey(user?.role);
  const canManageTableStatus = role === "ADMIN" || role === "MANAGER";
  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [selectedTable, setSelectedTable] = useState(null);

  useEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  useEffect(() => {
    dispatch(fetchTables());
  }, []);

  const handleSelectTable = (table) => {
    if (table.status !== "EMPTY") {
      Alert.alert("Thông báo", "Bàn đang bận, vui lòng chọn bàn khác.");
      return;
    }

    navigation.navigate("Orders", {
      screen: "CreateOrder",
      params: { tableId: table.id, tableName: table.tableName },
    });
  };

  const handleChangeStatus = (table) => {
    setSelectedTable(table);
    setStatusModalVisible(true);
  };

  const handlePickStatus = async (nextStatus) => {
    if (!selectedTable) return;

    setStatusModalVisible(false);
    if (selectedTable.status === nextStatus) return;

    try {
      await dispatch(
        changeTableStatus({ id: selectedTable.id, status: nextStatus }),
      ).unwrap();
    } catch (e) {
      Alert.alert("Lỗi", e.message || "Không thể cập nhật trạng thái bàn");
    }
  };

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
          activeOpacity={0.8}
        >
          <Ionicons name="log-out-outline" size={18} color="#fff" />
          <Text style={styles.logoutText}>Thoát</Text>
        </TouchableOpacity>
      </View>

      {/* Legend Bar */}
      <View style={styles.legendBar}>
        {Object.entries(STATUS_STYLES).map(([key, value]) => (
          <View key={key} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: value.text }]} />
            <Text style={styles.legendLabel}>{value.label}</Text>
          </View>
        ))}
      </View>

      {/* Grid of Tables */}
      <FlatList
        data={tables}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        columnWrapperStyle={styles.row}
        contentContainerStyle={styles.content}
        renderItem={({ item }) => {
          const statusStyle = STATUS_STYLES[item.status] || STATUS_STYLES.EMPTY;
          return (
            <TouchableOpacity
              style={[
                styles.card,
                { borderColor: statusStyle.text + "25" },
              ]}
              onPress={() => handleSelectTable(item)}
              activeOpacity={0.8}
            >
              {/* Card Header with Icon and Badge */}
              <View style={styles.cardHeader}>
                <View style={[styles.iconCircle, { backgroundColor: statusStyle.bg }]}>
                  <Ionicons
                    name={statusStyle.icon}
                    size={16}
                    color={statusStyle.text}
                  />
                </View>
                <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                  <Text style={[styles.statusBadgeText, { color: statusStyle.text }]}>
                    {statusStyle.label}
                  </Text>
                </View>
              </View>

              {/* Table details */}
              <Text style={styles.tableName}>
                {formatTableName(item.tableName)}
              </Text>
              
              <View style={styles.metaRow}>
                <Text style={styles.tableCode}>Mã: {item.tableCode}</Text>
                <View style={styles.capacityContainer}>
                  <Ionicons name="people-outline" size={13} color="#666666" style={{ marginRight: 3 }} />
                  <Text style={styles.capacityText}>{item.capacity}</Text>
                </View>
              </View>

              {/* Action Button for Managers / Admins */}
              {canManageTableStatus && (
                <TouchableOpacity
                  style={[styles.statusBtn, { borderColor: statusStyle.text + "60" }]}
                  onPress={() => handleChangeStatus(item)}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name="settings-outline"
                    size={13}
                    color={statusStyle.text}
                    style={{ marginRight: 4 }}
                  />
                  <Text style={[styles.statusBtnText, { color: statusStyle.text }]}>
                    Đổi trạng thái
                  </Text>
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.centered}>
            <Text style={styles.emptyText}>Chưa có dữ liệu bàn.</Text>
          </View>
        }
      />

      {/* Modern Status Modal */}
      <Modal
        visible={statusModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setStatusModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Chọn trạng thái cho {formatTableName(selectedTable?.tableName)}
            </Text>

            {Object.entries(STATUS_STYLES).map(([statusKey, statusConfig]) => {
              const isCurrent = selectedTable?.status === statusKey;
              return (
                <TouchableOpacity
                  key={statusKey}
                  style={[
                    styles.statusOption,
                    {
                      borderColor: isCurrent ? "#8C1D31" : "#EBE3E4",
                      backgroundColor: isCurrent ? "#FDF0F2" : "#FAF8F9",
                    },
                  ]}
                  onPress={() => handlePickStatus(statusKey)}
                  activeOpacity={0.7}
                >
                  <View style={styles.statusOptionLeft}>
                    <View
                      style={[
                        styles.statusOptionDot,
                        { backgroundColor: statusConfig.text },
                      ]}
                    />
                    <Text
                      style={[
                        styles.statusOptionText,
                        {
                          color: isCurrent ? "#8C1D31" : "#2C2C2C",
                          fontWeight: isCurrent ? "700" : "500",
                        },
                      ]}
                    >
                      {statusConfig.label}
                    </Text>
                  </View>
                  {isCurrent && (
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color="#8C1D31"
                    />
                  )}
                </TouchableOpacity>
              );
            })}

            <TouchableOpacity
              style={styles.cancelModalBtn}
              onPress={() => setStatusModalVisible(false)}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelModalText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAF8F9" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#FAF8F9" },
  emptyText: { color: "#777777", fontSize: 14 },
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
  
  // Legend Bar
  legendBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#FFFFFF",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#EBE3E4",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  legendLabel: {
    fontSize: 12,
    color: "#555555",
    fontWeight: "500",
  },

  // Grid
  content: { padding: 14, paddingBottom: 30 },
  row: { justifyContent: "space-between" },
  
  // Card
  card: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1.5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: "bold",
  },
  tableName: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#2C2C2C",
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  tableCode: {
    fontSize: 11,
    color: "#777777",
  },
  capacityContainer: {
    flexDirection: "row",
    alignItems: "center",
  },
  capacityText: {
    fontSize: 11,
    color: "#555555",
    fontWeight: "500",
  },
  statusBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 7,
  },
  statusBtnText: {
    fontSize: 11,
    fontWeight: "600",
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 24,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#721827",
    marginBottom: 18,
    textAlign: "center",
  },
  statusOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  statusOptionLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  statusOptionDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  statusOptionText: {
    fontSize: 14,
  },
  cancelModalBtn: {
    marginTop: 8,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: "#721827",
  },
  cancelModalText: {
    fontWeight: "bold",
    color: "#FFFFFF",
    fontSize: 14,
  },
});
