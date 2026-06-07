import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { updateUserProfile } from "../../store/authSlice";

export default function ProfileScreen({ navigation }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const loading = useSelector((state) => state.auth.loading);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [detailAddress, setDetailAddress] = useState("");

  // Việt Nam region API states
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [wards, setWards] = useState([]);

  const [selectedProvince, setSelectedProvince] = useState(null);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [selectedWard, setSelectedWard] = useState(null);

  // Search states for modals
  const [provinceSearch, setProvinceSearch] = useState("");
  const [districtSearch, setDistrictSearch] = useState("");
  const [wardSearch, setWardSearch] = useState("");

  const [cityModalVisible, setCityModalVisible] = useState(false);
  const [districtModalVisible, setDistrictModalVisible] = useState(false);
  const [wardModalVisible, setWardModalVisible] = useState(false);

  // Load user data on mount
  useEffect(() => {
    if (!user) {
      Alert.alert("Cần đăng nhập", "Vui lòng đăng nhập để xem thông tin cá nhân.", [
        {
          text: "Đăng nhập",
          onPress: () => navigation.navigate("Auth", { screen: "Login" }),
        },
      ]);
      return;
    }
    setFullName(user.fullName || "");
    setPhone(user.phone || "");
    setDetailAddress(user.deliveryAddress || "");
  }, [user]);

  // Fetch provinces on mount
  useEffect(() => {
    const loadProvinces = async () => {
      try {
        const response = await fetch("https://provinces.open-api.vn/api/?depth=1");
        const data = await response.json();
        setProvinces(data);
        
        if (user && user.provinceCode && user.provinceName) {
          const matched = data.find(p => p.code == user.provinceCode);
          if (matched) {
            setSelectedProvince(matched);
          } else {
            setSelectedProvince({ code: Number(user.provinceCode), name: user.provinceName });
          }
        }
      } catch (error) {
        console.error("Lỗi tải tỉnh thành: ", error);
      }
    };
    loadProvinces();
  }, [user]);

  // Fetch districts based on selected province
  useEffect(() => {
    if (!selectedProvince) {
      setDistricts([]);
      setSelectedDistrict(null);
      return;
    }
    const loadDistricts = async () => {
      try {
        const response = await fetch(`https://provinces.open-api.vn/api/p/${selectedProvince.code}?depth=2`);
        const data = await response.json();
        const loadedDistricts = data.districts || [];
        setDistricts(loadedDistricts);

        if (user && user.provinceCode == selectedProvince.code && user.districtCode && user.districtName) {
          const matched = loadedDistricts.find(d => d.code == user.districtCode);
          if (matched) {
            setSelectedDistrict(matched);
          } else {
            setSelectedDistrict({ code: Number(user.districtCode), name: user.districtName });
          }
        }
      } catch (error) {
        console.error("Lỗi tải quận huyện: ", error);
      }
    };
    loadDistricts();
  }, [selectedProvince, user]);

  // Fetch wards based on selected district
  useEffect(() => {
    if (!selectedDistrict) {
      setWards([]);
      setSelectedWard(null);
      return;
    }
    const loadWards = async () => {
      try {
        const response = await fetch(`https://provinces.open-api.vn/api/d/${selectedDistrict.code}?depth=2`);
        const data = await response.json();
        const loadedWards = data.wards || [];
        setWards(loadedWards);

        if (user && user.districtCode == selectedDistrict.code && user.wardCode && user.wardName) {
          const matched = loadedWards.find(w => w.code == user.wardCode);
          if (matched) {
            setSelectedWard(matched);
          } else {
            setSelectedWard({ code: Number(user.wardCode), name: user.wardName });
          }
        }
      } catch (error) {
        console.error("Lỗi tải phường xã: ", error);
      }
    };
    loadWards();
  }, [selectedDistrict, user]);

  const filteredProvinces = useMemo(() => {
    return provinces.filter((p) =>
      p.name.toLowerCase().includes(provinceSearch.toLowerCase())
    );
  }, [provinces, provinceSearch]);

  const filteredDistricts = useMemo(() => {
    return districts.filter((d) =>
      d.name.toLowerCase().includes(districtSearch.toLowerCase())
    );
  }, [districts, districtSearch]);

  const filteredWards = useMemo(() => {
    return wards.filter((w) =>
      w.name.toLowerCase().includes(wardSearch.toLowerCase())
    );
  }, [wards, wardSearch]);

  const handleSave = async () => {
    if (!fullName.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập họ tên.");
      return;
    }
    if (!phone.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập số điện thoại.");
      return;
    }

    const payload = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      deliveryAddress: detailAddress.trim() || null,
      provinceCode: selectedProvince ? String(selectedProvince.code) : null,
      provinceName: selectedProvince ? selectedProvince.name : null,
      districtCode: selectedDistrict ? String(selectedDistrict.code) : null,
      districtName: selectedDistrict ? selectedDistrict.name : null,
      wardCode: selectedWard ? String(selectedWard.code) : null,
      wardName: selectedWard ? selectedWard.name : null,
    };

    try {
      await dispatch(updateUserProfile(payload)).unwrap();
      Alert.alert("Thành công", "Thông tin cá nhân đã được cập nhật.", [
        {
          text: "Đồng ý",
          onPress: () => navigation.navigate("Main"),
        },
      ]);
    } catch (error) {
      Alert.alert("Lỗi", error || "Không thể cập nhật thông tin cá nhân");
    }
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.navigate("Main")} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Thông tin cá nhân</Text>
        <View style={{ width: 44 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.profileCard}>
          <Text style={styles.sectionTitle}>Thông tin tài khoản</Text>

          {/* Full Name */}
          <Text style={styles.fieldLabel}>Họ và tên</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="person-outline" size={16} color="#8A8A8A" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
              placeholder="Nhập họ và tên"
              placeholderTextColor="#A0A0A0"
            />
          </View>

          {/* Phone */}
          <Text style={styles.fieldLabel}>Số điện thoại</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="call-outline" size={16} color="#8A8A8A" style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              value={phone}
              onChangeText={setPhone}
              placeholder="Nhập số điện thoại liên hệ"
              placeholderTextColor="#A0A0A0"
              keyboardType="phone-pad"
            />
          </View>

          <View style={styles.divider} />

          <Text style={styles.sectionTitle}>Địa chỉ giao hàng mặc định</Text>

          {/* Tỉnh / Thành phố */}
          <Text style={styles.fieldLabel}>Tỉnh / Thành phố</Text>
          <TouchableOpacity
            style={styles.pickerContainer}
            onPress={() => setCityModalVisible(true)}
            activeOpacity={0.7}
          >
            <Ionicons name="location-outline" size={16} color="#8A8A8A" style={styles.inputIcon} />
            <Text style={[styles.pickerText, !selectedProvince && styles.placeholderText]}>
              {selectedProvince ? selectedProvince.name : "Chọn Tỉnh / Thành phố"}
            </Text>
            <Ionicons name="chevron-down" size={16} color="#8A8A8A" />
          </TouchableOpacity>

          {/* Quận / Huyện */}
          <Text style={styles.fieldLabel}>Quận / Huyện</Text>
          <TouchableOpacity
            style={[styles.pickerContainer, !selectedProvince && styles.pickerDisabled]}
            onPress={() => selectedProvince && setDistrictModalVisible(true)}
            disabled={!selectedProvince}
            activeOpacity={0.7}
          >
            <Ionicons name="map-outline" size={16} color="#8A8A8A" style={styles.inputIcon} />
            <Text style={[styles.pickerText, !selectedDistrict && styles.placeholderText]}>
              {selectedDistrict ? selectedDistrict.name : "Chọn Quận / Huyện"}
            </Text>
            <Ionicons name="chevron-down" size={16} color="#8A8A8A" />
          </TouchableOpacity>

          {/* Phường / Xã */}
          <Text style={styles.fieldLabel}>Phường / Xã</Text>
          <TouchableOpacity
            style={[styles.pickerContainer, !selectedDistrict && styles.pickerDisabled]}
            onPress={() => selectedDistrict && setWardModalVisible(true)}
            disabled={!selectedDistrict}
            activeOpacity={0.7}
          >
            <Ionicons name="pin-outline" size={16} color="#8A8A8A" style={styles.inputIcon} />
            <Text style={[styles.pickerText, !selectedWard && styles.placeholderText]}>
              {selectedWard ? selectedWard.name : "Chọn Phường / Xã"}
            </Text>
            <Ionicons name="chevron-down" size={16} color="#8A8A8A" />
          </TouchableOpacity>

          {/* Địa chỉ chi tiết */}
          <Text style={styles.fieldLabel}>Địa chỉ chi tiết (Số nhà, tên đường...)</Text>
          <View style={styles.inputContainerMultiline}>
            <Ionicons name="pin-outline" size={16} color="#8A8A8A" style={styles.inputIconMultiline} />
            <TextInput
              style={[styles.input, styles.addressInput]}
              value={detailAddress}
              onChangeText={setDetailAddress}
              placeholder="Nhập số nhà, ngõ/ngách, tên đường..."
              placeholderTextColor="#A0A0A0"
              multiline
            />
          </View>
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[styles.saveBtn, loading && { opacity: 0.7 }]}
          disabled={loading}
          onPress={handleSave}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#FFF" />
          ) : (
            <>
              <Text style={styles.saveBtnText}>Lưu thông tin</Text>
              <Ionicons name="checkmark-circle-outline" size={18} color="#FFF" style={{ marginLeft: 6 }} />
            </>
          )}
        </TouchableOpacity>
      </ScrollView>

      {/* Modal chọn Tỉnh/Thành */}
      <Modal
        visible={cityModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCityModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Chọn Tỉnh / Thành phố</Text>
            
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={16} color="#8A8A8A" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.searchInput}
                value={provinceSearch}
                onChangeText={setProvinceSearch}
                placeholder="Tìm kiếm tỉnh/thành phố..."
                placeholderTextColor="#A0A0A0"
              />
              {provinceSearch.length > 0 && (
                <TouchableOpacity onPress={() => setProvinceSearch("")}>
                  <Ionicons name="close-circle" size={16} color="#8A8A8A" />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView style={{ maxHeight: 250 }} showsVerticalScrollIndicator={false}>
              {filteredProvinces.map((province) => (
                <TouchableOpacity
                  key={province.code}
                  style={[
                    styles.modalOption,
                    selectedProvince?.code === province.code && styles.modalOptionActive,
                  ]}
                  onPress={() => {
                    setSelectedProvince(province);
                    setSelectedDistrict(null);
                    setSelectedWard(null);
                    setProvinceSearch("");
                    setCityModalVisible(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      selectedProvince?.code === province.code && styles.modalOptionTextActive,
                    ]}
                  >
                    {province.name}
                  </Text>
                  {selectedProvince?.code === province.code && (
                    <Ionicons name="checkmark-circle" size={18} color="#721827" />
                  )}
                </TouchableOpacity>
              ))}
              {filteredProvinces.length === 0 && (
                <Text style={styles.noResultText}>Không tìm thấy kết quả</Text>
              )}
            </ScrollView>
            <TouchableOpacity
              style={styles.cancelModalBtn}
              onPress={() => {
                setProvinceSearch("");
                setCityModalVisible(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelModalText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal chọn Quận/Huyện */}
      <Modal
        visible={districtModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setDistrictModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Chọn Quận / Huyện</Text>
            
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={16} color="#8A8A8A" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.searchInput}
                value={districtSearch}
                onChangeText={setDistrictSearch}
                placeholder="Tìm kiếm quận/huyện..."
                placeholderTextColor="#A0A0A0"
              />
              {districtSearch.length > 0 && (
                <TouchableOpacity onPress={() => setDistrictSearch("")}>
                  <Ionicons name="close-circle" size={16} color="#8A8A8A" />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView style={{ maxHeight: 250 }} showsVerticalScrollIndicator={false}>
              {filteredDistricts.map((district) => (
                <TouchableOpacity
                  key={district.code}
                  style={[
                    styles.modalOption,
                    selectedDistrict?.code === district.code && styles.modalOptionActive,
                  ]}
                  onPress={() => {
                    setSelectedDistrict(district);
                    setSelectedWard(null);
                    setDistrictSearch("");
                    setDistrictModalVisible(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      selectedDistrict?.code === district.code && styles.modalOptionTextActive,
                    ]}
                  >
                    {district.name}
                  </Text>
                  {selectedDistrict?.code === district.code && (
                    <Ionicons name="checkmark-circle" size={18} color="#721827" />
                  )}
                </TouchableOpacity>
              ))}
              {filteredDistricts.length === 0 && (
                <Text style={styles.noResultText}>Không tìm thấy kết quả</Text>
              )}
            </ScrollView>
            <TouchableOpacity
              style={styles.cancelModalBtn}
              onPress={() => {
                setDistrictSearch("");
                setDistrictModalVisible(false);
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.cancelModalText}>Đóng</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Modal chọn Phường/Xã */}
      <Modal
        visible={wardModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setWardModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Chọn Phường / Xã</Text>
            
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={16} color="#8A8A8A" style={{ marginRight: 6 }} />
              <TextInput
                style={styles.searchInput}
                value={wardSearch}
                onChangeText={setWardSearch}
                placeholder="Tìm kiếm phường/xã..."
                placeholderTextColor="#A0A0A0"
              />
              {wardSearch.length > 0 && (
                <TouchableOpacity onPress={() => setWardSearch("")}>
                  <Ionicons name="close-circle" size={16} color="#8A8A8A" />
                </TouchableOpacity>
              )}
            </View>

            <ScrollView style={{ maxHeight: 250 }} showsVerticalScrollIndicator={false}>
              {filteredWards.map((ward) => (
                <TouchableOpacity
                  key={ward.code}
                  style={[
                    styles.modalOption,
                    selectedWard?.code === ward.code && styles.modalOptionActive,
                  ]}
                  onPress={() => {
                    setSelectedWard(ward);
                    setWardSearch("");
                    setWardModalVisible(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.modalOptionText,
                      selectedWard?.code === ward.code && styles.modalOptionTextActive,
                    ]}
                  >
                    {ward.name}
                  </Text>
                  {selectedWard?.code === ward.code && (
                    <Ionicons name="checkmark-circle" size={18} color="#721827" />
                  )}
                </TouchableOpacity>
              ))}
              {filteredWards.length === 0 && (
                <Text style={styles.noResultText}>Không tìm thấy kết quả</Text>
              )}
            </ScrollView>
            <TouchableOpacity
              style={styles.cancelModalBtn}
              onPress={() => {
                setWardSearch("");
                setWardModalVisible(false);
              }}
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
  container: { flex: 1, backgroundColor: "#F7F5F5" },
  header: {
    backgroundColor: "#721827",
    paddingTop: 56,
    paddingBottom: 20,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { color: "#FFF", fontSize: 18, fontWeight: "900" },
  scrollContent: { padding: 16, paddingBottom: 40 },
  profileCard: {
    backgroundColor: "#FFF",
    borderRadius: 24,
    padding: 16,
    borderWidth: 1,
    borderColor: "#EBE3E4",
    shadowColor: "#721827",
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: "900",
    color: "#721827",
    marginBottom: 14,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: "#F4EDE4",
    marginVertical: 18,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#7A7A7A",
    marginBottom: 6,
    marginLeft: 4,
  },
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
    paddingHorizontal: 12,
    marginBottom: 14,
  },
  inputContainerMultiline: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "#FFF",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  inputIcon: { marginRight: 8 },
  inputIconMultiline: { marginRight: 8, marginTop: 4 },
  input: {
    flex: 1,
    paddingVertical: 10,
    fontSize: 13.5,
    color: "#2E2E2E",
    fontWeight: "600",
  },
  addressInput: {
    height: 70,
    textAlignVertical: "top",
  },
  pickerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFF",
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 14,
  },
  pickerDisabled: {
    backgroundColor: "#F2EFF0",
    borderColor: "#E0D5D6",
    opacity: 0.6,
  },
  pickerText: {
    flex: 1,
    fontSize: 13.5,
    color: "#2E2E2E",
    fontWeight: "600",
  },
  placeholderText: {
    color: "#A0A0A0",
    fontWeight: "500",
  },
  saveBtn: {
    backgroundColor: "#721827",
    borderRadius: 20,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#721827",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  saveBtnText: {
    color: "#FFF",
    fontSize: 15,
    fontWeight: "900",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(28, 17, 8, 0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: "900",
    color: "#721827",
    marginBottom: 12,
    textAlign: "center",
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F7F5F5",
    borderRadius: 14,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: "#EBE3E4",
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 8,
    fontSize: 13,
    color: "#2E2E2E",
  },
  modalOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#F4EDE4",
  },
  modalOptionActive: {
    backgroundColor: "#FCF9FA",
  },
  modalOptionText: {
    fontSize: 13.5,
    color: "#2E2E2E",
    fontWeight: "600",
  },
  modalOptionTextActive: {
    color: "#721827",
    fontWeight: "800",
  },
  noResultText: {
    paddingVertical: 20,
    textAlign: "center",
    color: "#8A8A8A",
    fontSize: 13,
  },
  cancelModalBtn: {
    backgroundColor: "#FCF9FA",
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: "center",
    marginTop: 14,
  },
  cancelModalText: {
    color: "#721827",
    fontSize: 13.5,
    fontWeight: "800",
  },
});
