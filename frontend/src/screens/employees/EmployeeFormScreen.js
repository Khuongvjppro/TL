import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ScrollView,
  Modal,
  FlatList,
  ActivityIndicator,
} from "react-native";
import { useDispatch } from "react-redux";
import { addEmployee, editEmployee } from "../../store/employeeSlice";
import { getUnassignedUsers } from "../../api/employeeApi";
import { Ionicons } from "@expo/vector-icons";

export default function EmployeeFormScreen({ navigation, route }) {
  const dispatch = useDispatch();
  const existing = route.params?.employee;

  const [userId, setUserId] = useState(existing?.userId?.toString() || "");
  const [employeeCode, setEmployeeCode] = useState(
    existing?.employeeCode || "",
  );
  const [position, setPosition] = useState(existing?.position || "STAFF");
  const [hireDate, setHireDate] = useState(existing?.hireDate || "");
  const [salary, setSalary] = useState(existing?.salary?.toString() || "");
  const [status, setStatus] = useState(existing?.status || "ACTIVE");
  const [loading, setLoading] = useState(false);

  const [unassignedUsers, setUnassignedUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [showUserModal, setShowUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    if (!existing) {
      const fetchUsers = async () => {
        setLoadingUsers(true);
        try {
          const response = await getUnassignedUsers();
          setUnassignedUsers(response.data || []);
        } catch (error) {
          console.error("Lỗi lấy danh sách tài khoản:", error);
          Alert.alert("Lỗi", "Không thể tải danh sách tài khoản chưa liên kết");
        } finally {
          setLoadingUsers(false);
        }
      };
      fetchUsers();
    }
  }, [existing]);

  const handleSave = async () => {
    if (!userId || !employeeCode) {
      Alert.alert("Lỗi", "Vui lòng chọn tài khoản liên kết và nhập mã nhân viên");
      return;
    }

    const payload = {
      userId: Number(userId),
      employeeCode: employeeCode.trim(),
      position: position.trim() || null,
      hireDate: hireDate.trim() || null,
      salary: salary ? Number(salary) : null,
      status: status.trim().toUpperCase() || "ACTIVE",
    };

    setLoading(true);
    try {
      if (existing) {
        await dispatch(
          editEmployee({ id: existing.id, data: payload }),
        ).unwrap();
      } else {
        await dispatch(addEmployee(payload)).unwrap();
      }
      Alert.alert(
        "Thành công",
        existing ? "Đã cập nhật nhân viên" : "Đã thêm nhân viên",
      );
      navigation.goBack();
    } catch (e) {
      Alert.alert("Lỗi", e.message || "Không thể lưu nhân viên");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ padding: 16 }}
    >
      <Text style={styles.label}>Tài khoản liên kết *</Text>
      {existing ? (
        <View style={[styles.input, styles.disabledInput]}>
          <Text style={styles.disabledText}>
            {existing.fullName} ({existing.username}) - {existing.role}
          </Text>
        </View>
      ) : (
        <TouchableOpacity
          style={styles.pickerButton}
          onPress={() => setShowUserModal(true)}
          disabled={loadingUsers}
        >
          <Text
            style={[
              styles.pickerButtonText,
              !selectedUser && { color: "#8A8A8A" },
            ]}
          >
            {selectedUser
              ? `${selectedUser.fullName} (${selectedUser.username}) - ${selectedUser.role}`
              : loadingUsers
              ? "Đang tải danh sách tài khoản..."
              : "Chọn tài khoản..."}
          </Text>
          <Ionicons name="chevron-down" size={20} color="#721827" />
        </TouchableOpacity>
      )}

      <Text style={styles.label}>Mã nhân viên *</Text>
      <TextInput
        style={styles.input}
        value={employeeCode}
        onChangeText={setEmployeeCode}
        placeholder="VD: EMP-STF-02"
        placeholderTextColor="#8A8A8A"
      />

      <Text style={styles.label}>Chức vụ</Text>
      <TextInput
        style={styles.input}
        value={position}
        onChangeText={setPosition}
        placeholder="STAFF / MANAGER"
        placeholderTextColor="#8A8A8A"
      />

      <Text style={styles.label}>Ngày vào làm (YYYY-MM-DD)</Text>
      <TextInput
        style={styles.input}
        value={hireDate}
        onChangeText={setHireDate}
        placeholder="2026-04-15"
        placeholderTextColor="#8A8A8A"
      />

      <Text style={styles.label}>Lương</Text>
      <TextInput
        style={styles.input}
        value={salary}
        onChangeText={setSalary}
        keyboardType="numeric"
        placeholder="7000000"
        placeholderTextColor="#8A8A8A"
      />

      <Text style={styles.label}>Trạng thái</Text>
      <TextInput
        style={styles.input}
        value={status}
        onChangeText={setStatus}
        placeholder="ACTIVE / INACTIVE"
        placeholderTextColor="#8A8A8A"
      />

      <TouchableOpacity
        style={styles.saveBtn}
        onPress={handleSave}
        disabled={loading}
      >
        <Text style={styles.saveText}>{loading ? "Đang lưu..." : "Lưu"}</Text>
      </TouchableOpacity>

      <Modal
        visible={showUserModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowUserModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Chọn tài khoản liên kết</Text>
              <TouchableOpacity onPress={() => setShowUserModal(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            {loadingUsers ? (
              <ActivityIndicator size="large" color="#8C1D31" style={{ margin: 20 }} />
            ) : unassignedUsers.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>
                  Không tìm thấy tài khoản STAFF/MANAGER/ADMIN nào chưa có hồ sơ nhân viên.
                </Text>
                <Text style={styles.emptySubtext}>
                  Vui lòng tạo hoặc đăng ký tài khoản mới trước.
                </Text>
              </View>
            ) : (
              <FlatList
                data={unassignedUsers}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={styles.userItem}
                    onPress={() => {
                      setSelectedUser(item);
                      setUserId(item.id.toString());
                      if (!employeeCode) {
                        setEmployeeCode(`EMP-${item.role}-${item.username}`.toUpperCase());
                      }
                      setPosition(item.role);
                      setShowUserModal(false);
                    }}
                  >
                    <View style={styles.userItemInfo}>
                      <Text style={styles.userName}>{item.fullName}</Text>
                      <Text style={styles.userSub}>Username: {item.username}</Text>
                    </View>
                    <View style={styles.userRoleBadge}>
                      <Text style={styles.userRoleText}>{item.role}</Text>
                    </View>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  label: {
    fontWeight: "bold",
    color: "#721827",
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    elevation: 1,
    borderWidth: 1,
    borderColor: "#EBE3E4",
  },
  disabledInput: {
    backgroundColor: "#F5F5F5",
    borderColor: "#DCDCDC",
  },
  disabledText: {
    color: "#777",
    fontSize: 15,
  },
  pickerButton: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    elevation: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#EBE3E4",
  },
  pickerButtonText: {
    fontSize: 15,
    color: "#333",
    fontWeight: "500",
  },
  saveBtn: {
    marginTop: 24,
    backgroundColor: "#8C1D31",
    borderRadius: 12,
    padding: 16,
    alignItems: "center",
  },
  saveText: { color: "#fff", fontWeight: "bold", fontSize: 16 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "75%",
    minHeight: "40%",
    padding: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
    paddingBottom: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#721827",
  },
  userItem: {
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#F9F9F9",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#FCFBFB",
    borderRadius: 8,
    marginVertical: 4,
  },
  userItemInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#333",
  },
  userSub: {
    fontSize: 13,
    color: "#666",
    marginTop: 2,
  },
  userRoleBadge: {
    backgroundColor: "#F5D6DC",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  userRoleText: {
    fontSize: 11,
    fontWeight: "bold",
    color: "#8C1D31",
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  emptyText: {
    fontSize: 15,
    color: "#333",
    textAlign: "center",
    fontWeight: "600",
  },
  emptySubtext: {
    fontSize: 13,
    color: "#8A8A8A",
    textAlign: "center",
    marginTop: 8,
  },
});

