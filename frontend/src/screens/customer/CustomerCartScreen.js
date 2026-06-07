import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  Image,
  TextInput,
  Modal,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { placeOrder } from "../../store/orderSlice";
import { clearCart, decreaseItem, increaseItem } from "../../store/cartSlice";
import { fetchProducts } from "../../store/productSlice";
import { getProductImageUrl } from "../../utils/productImage";
import { createVnpayOrderPayment } from "../../store/paymentSlice";

const FREE_SHIP_THRESHOLD = 120000;

const calculateShippingFee = (subtotalAmount, deliveryAddress) => {
  if (!subtotalAmount || subtotalAmount >= FREE_SHIP_THRESHOLD) return 0;

  const normalized = (deliveryAddress || "").toLowerCase();

  const containsAny = (text, ...values) => {
    return values.some(val => text.includes(val));
  };

  if (containsAny(normalized, "quận 1", "q1", "quận 3", "q3", "quận 5", "q5", "quận 10", "q10", "phú nhuận", "bình thạnh", "gò vấp", "tân bình")) {
    return 15000;
  }

  if (containsAny(normalized, "quận 7", "q7", "quận 8", "q8", "quận 12", "q12", "tân phú", "bình tân", "thủ đức", "tp thủ đức", "nhà bè", "hóc môn")) {
    return 20000;
  }

  if (containsAny(normalized, "củ chi", "cần giờ", "long an", "dĩ an", "thủ dầu một", "biên hòa", "bình dương")) {
    return 30000;
  }

  return 25000;
};

export default function CustomerCartScreen({ navigation }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const products = useSelector((state) => state.products.list);
  const cartItemsMap = useSelector((state) => state.cart.items);
  const [submitting, setSubmitting] = useState(false);
  const [recipientName, setRecipientName] = useState("");
  const [recipientPhone, setRecipientPhone] = useState("");
  const [detailAddress, setDetailAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [orderNote, setOrderNote] = useState("");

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
  const [paymentModalVisible, setPaymentModalVisible] = useState(false);

  // Fetch provinces on mount
  useEffect(() => {
    const loadProvinces = async () => {
      try {
        const response = await fetch("https://provinces.open-api.vn/api/?depth=1");
        const data = await response.json();
        setProvinces(data);
        
        if (user && user.provinceCode && user.provinceName) {
          setSelectedProvince({ code: Number(user.provinceCode), name: user.provinceName });
        } else {
          // Find HCMC by default and set it
          const hcmc = data.find(p => p.name.includes("Hồ Chí Minh"));
          if (hcmc) {
            setSelectedProvince(hcmc);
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

        // If the province matches user's saved province, default to user's saved district
        if (user && user.provinceCode == selectedProvince.code && user.districtCode && user.districtName) {
          const matched = loadedDistricts.find(d => d.code == user.districtCode);
          if (matched) {
            setSelectedDistrict(matched);
            return;
          }
        }

        // If the province is HCMC, default to "Quận 1"
        if (selectedProvince.name.includes("Hồ Chí Minh")) {
          const q1 = loadedDistricts.find(d => d.name === "Quận 1");
          if (q1) {
            setSelectedDistrict(q1);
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

        // If the district matches user's saved district, default to user's saved ward
        if (user && user.districtCode == selectedDistrict.code && user.wardCode && user.wardName) {
          const matched = loadedWards.find(w => w.code == user.wardCode);
          if (matched) {
            setSelectedWard(matched);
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

  useEffect(() => {
    if (!products.length) {
      dispatch(fetchProducts());
    }
    if (!user) {
      Alert.alert("Cần đăng nhập", "Vui lòng đăng nhập để vào giỏ hàng.", [
        {
          text: "Đăng nhập",
          onPress: () => {
            const parentNav = navigation.getParent();
            if (parentNav) {
              parentNav.navigate("Auth", { screen: "Login" });
              return;
            }
            navigation.navigate("Auth", { screen: "Login" });
          },
        },
      ]);
    }
  }, [user, navigation, dispatch, products.length]);

  useEffect(() => {
    if (!user) return;
    setRecipientName((prev) => prev || user.fullName || "");
    setRecipientPhone((prev) => prev || user.phone || "");
    setDetailAddress((prev) => prev || user.deliveryAddress || "");
  }, [user]);

  const cartItems = useMemo(() => {
    return Object.entries(cartItemsMap)
      .filter(([, qty]) => qty > 0)
      .map(([productId, qty]) => {
        const product = products.find((p) => p.id === Number(productId));
        return product
          ? {
              productId: product.id,
              name: product.name,
              quantity: qty,
              unitPrice: Number(product.price),
              subtotal: Number(product.price) * qty,
              imageUrl: product.imageUrl || getProductImageUrl(product.name),
            }
          : null;
      })
      .filter(Boolean);
  }, [cartItemsMap, products]);

  const finalAddress = useMemo(() => {
    const addressParts = [
      detailAddress.trim(),
      selectedWard?.name,
      selectedDistrict?.name,
      selectedProvince?.name
    ].filter(Boolean);
    return addressParts.join(", ");
  }, [detailAddress, selectedWard, selectedDistrict, selectedProvince]);

  const subtotalAmount = cartItems.reduce((sum, i) => sum + i.subtotal, 0);
  const shippingFee = calculateShippingFee(subtotalAmount, finalAddress);
  const totalAmount = subtotalAmount + shippingFee;

  // Free shipping progress logic
  const isFreeShip = subtotalAmount >= FREE_SHIP_THRESHOLD;
  const freeShipPercent = Math.min((subtotalAmount / FREE_SHIP_THRESHOLD) * 100, 100);
  const amountLeftToFreeShip = FREE_SHIP_THRESHOLD - subtotalAmount;

  const handleCheckout = async () => {
    if (!user) {
      Alert.alert("Cần đăng nhập", "Vui lòng đăng nhập để đặt món.", [
        {
          text: "Đăng nhập",
          onPress: () => navigation.navigate("Auth", { screen: "Login" }),
        },
        { text: "Hủy", style: "cancel" },
      ]);
      return;
    }

    if (cartItems.length === 0) {
      Alert.alert("Thông báo", "Bạn chưa chọn món nào.");
      return;
    }

    if (!recipientName.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập tên người nhận.");
      return;
    }

    if (!recipientPhone.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập số điện thoại.");
      return;
    }

    if (!selectedProvince) {
      Alert.alert("Thiếu thông tin", "Vui lòng chọn Tỉnh/Thành phố.");
      return;
    }

    if (!selectedDistrict) {
      Alert.alert("Thiếu thông tin", "Vui lòng chọn Quận/Huyện.");
      return;
    }

    if (!selectedWard) {
      Alert.alert("Thiếu thông tin", "Vui lòng chọn Phường/Xã.");
      return;
    }

    if (!detailAddress.trim()) {
      Alert.alert("Thiếu thông tin", "Vui lòng nhập địa chỉ nhận hàng chi tiết.");
      return;
    }

    const payload = {
      note: orderNote?.trim() || "Đơn từ trang customer",
      customerName: recipientName.trim(),
      customerPhone: recipientPhone.trim(),
      deliveryAddress: finalAddress,
      items: cartItems.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
      })),
    };

    try {
      setSubmitting(true);
      const createdOrder = await dispatch(placeOrder(payload)).unwrap();
      dispatch(clearCart());

      // Phân luồng xử lý phương thức thanh toán
      if (paymentMethod === "VNPAY") {
        try {
          const res = await dispatch(createVnpayOrderPayment(createdOrder.id)).unwrap();
          if (res?.paymentUrl) {
            navigation.navigate("VnpayWebView", {
              paymentUrl: res.paymentUrl,
              orderId: createdOrder.id,
            });
          } else {
            Alert.alert(
              "Lỗi thanh toán",
              "Không khởi tạo được cổng thanh toán VNPay. Vui lòng thử lại trong Đơn của tôi.",
              [{ text: "Đồng ý", onPress: () => navigation.navigate("CustomerOrders") }]
            );
          }
        } catch (payErr) {
          Alert.alert(
            "Lỗi thanh toán",
            payErr.message || "Không thể khởi động VNPay. Hãy thử lại trong Đơn của tôi.",
            [{ text: "Đồng ý", onPress: () => navigation.navigate("CustomerOrders") }]
          );
        }
      } else {
        // Tiền mặt khi nhận hàng (CASH)
        Alert.alert(
          "Đặt hàng thành công",
          `Mã đơn #${createdOrder.id}\nTổng thanh toán: ${Number(createdOrder.totalAmount || 0).toLocaleString()}đ\nPhương thức: Tiền mặt khi nhận hàng.`,
          [
            {
              text: "Xem đơn của tôi",
              onPress: () => navigation.navigate("CustomerOrders"),
            },
          ]
        );
      }
    } catch (e) {
      Alert.alert("Lỗi", e.message || "Không thể đặt món");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTitleRow}>
          <Text style={styles.title}>Giỏ hàng của bạn</Text>
          <View style={styles.badgeContainer}>
            <Text style={styles.badgeText}>{cartItems.length} món</Text>
          </View>
        </View>
        <Text style={styles.subTitle}>Kiểm tra món ngon trước khi thanh toán</Text>
      </View>

      <FlatList
        data={cartItems}
        keyExtractor={(item) => item.productId.toString()}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.checkoutCard}>
            {/* Free Shipping Progress Tracker */}
            {subtotalAmount > 0 && (
              <View style={styles.freeShipBox}>
                <View style={styles.freeShipHeader}>
                  <Ionicons
                    name={isFreeShip ? "gift" : "bicycle-outline"}
                    size={18}
                    color={isFreeShip ? "#1D7A46" : "#D4526A"}
                  />
                  <Text style={[styles.freeShipText, isFreeShip && styles.freeShipTextActive]}>
                    {isFreeShip
                      ? "Đơn hàng đã được miễn phí vận chuyển!"
                      : `Mua thêm ${amountLeftToFreeShip.toLocaleString()}đ để Freeship`}
                  </Text>
                </View>
                <View style={styles.progressBarBg}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { width: `${freeShipPercent}%` },
                      isFreeShip && { backgroundColor: "#1D7A46" },
                    ]}
                  />
                </View>
              </View>
            )}

            <Text style={styles.checkoutTitle}>Thông tin nhận hàng</Text>
            
            <View style={styles.inputContainer}>
              <Ionicons name="person-outline" size={16} color="#8A8A8A" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={recipientName}
                onChangeText={setRecipientName}
                placeholder="Tên người nhận"
                placeholderTextColor="#A0A0A0"
              />
            </View>

            <View style={styles.inputContainer}>
              <Ionicons name="call-outline" size={16} color="#8A8A8A" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                value={recipientPhone}
                onChangeText={setRecipientPhone}
                placeholder="Số điện thoại liên hệ"
                placeholderTextColor="#A0A0A0"
                keyboardType="phone-pad"
              />
            </View>

            {/* Bộ chọn Tỉnh/Thành */}
            <View style={styles.selectorLabelContainer}>
              <Text style={styles.fieldLabel}>Tỉnh / Thành phố</Text>
            </View>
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

            {/* Bộ chọn Quận/Huyện */}
            <View style={styles.selectorLabelContainer}>
              <Text style={styles.fieldLabel}>Quận / Huyện</Text>
            </View>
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

            {/* Bộ chọn Phường/Xã */}
            <View style={styles.selectorLabelContainer}>
              <Text style={styles.fieldLabel}>Phường / Xã</Text>
            </View>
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

            <View style={styles.selectorLabelContainer}>
              <Text style={styles.fieldLabel}>Địa chỉ chi tiết (Số nhà, tên đường...)</Text>
            </View>
            <View style={styles.inputContainerMultiline}>
              <Ionicons name="pin-outline" size={16} color="#8A8A8A" style={styles.inputIconMultiline} />
              <TextInput
                style={[styles.input, styles.addressInput]}
                value={detailAddress}
                onChangeText={setDetailAddress}
                placeholder="Nhập số nhà, ngõ/ngách, tên đường, phường/xã..."
                placeholderTextColor="#A0A0A0"
                multiline
              />
            </View>

            <View style={styles.selectorLabelContainer}>
              <Text style={styles.fieldLabel}>Ghi chú đơn hàng (Tùy chọn)</Text>
            </View>
            <View style={styles.inputContainerMultiline}>
              <Ionicons name="document-text-outline" size={16} color="#8A8A8A" style={styles.inputIconMultiline} />
              <TextInput
                style={[styles.input, styles.noteInput]}
                value={orderNote}
                onChangeText={setOrderNote}
                placeholder="Ghi chú thêm cho shipper (ít đường, ít đá...)"
                placeholderTextColor="#A0A0A0"
                multiline
              />
            </View>

            {/* Chọn phương thức thanh toán */}
            <Text style={styles.checkoutTitle}>Phương thức thanh toán</Text>
            <View style={styles.paymentSelectionRow}>
              <TouchableOpacity
                style={[
                  styles.paymentOptionBtn,
                  paymentMethod === "CASH" && styles.paymentOptionBtnActive,
                ]}
                onPress={() => setPaymentMethod("CASH")}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="cash-outline"
                  size={16}
                  color={paymentMethod === "CASH" ? "#FFF" : "#721827"}
                />
                <Text
                  style={[
                    styles.paymentOptionText,
                    paymentMethod === "CASH" && styles.paymentOptionTextActive,
                  ]}
                >
                  Tiền mặt (COD)
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.paymentOptionBtn,
                  paymentMethod === "VNPAY" && styles.paymentOptionBtnActive,
                ]}
                onPress={() => setPaymentMethod("VNPAY")}
                activeOpacity={0.7}
              >
                <Ionicons
                  name="qr-code-outline"
                  size={16}
                  color={paymentMethod === "VNPAY" ? "#FFF" : "#721827"}
                />
                <Text
                  style={[
                    styles.paymentOptionText,
                    paymentMethod === "VNPAY" && styles.paymentOptionTextActive,
                  ]}
                >
                  Cổng VNPay
                </Text>
              </TouchableOpacity>
            </View>

            {/* Receipt invoice card design */}
            <View style={styles.invoicePanel}>
              <View style={styles.dashedLine} />
              <Text style={styles.invoiceTitle}>Chi tiết hóa đơn</Text>
              
              <View style={styles.invoiceRow}>
                <Text style={styles.invoiceLabel}>Tiền món ăn</Text>
                <Text style={styles.invoiceValue}>
                  {subtotalAmount.toLocaleString()}đ
                </Text>
              </View>
              
              <View style={styles.invoiceRow}>
                <Text style={styles.invoiceLabel}>Phí giao hàng</Text>
                <Text style={styles.invoiceValue}>
                  {shippingFee > 0 ? `${shippingFee.toLocaleString()}đ` : "Miễn phí"}
                </Text>
              </View>

              <View style={styles.dashedLineSeparator} />

              <View style={[styles.invoiceRow, styles.invoiceTotalRow]}>
                <Text style={styles.invoiceTotalLabel}>Cần thanh toán</Text>
                <Text style={styles.invoiceTotalValue}>
                  {totalAmount.toLocaleString()}đ
                </Text>
              </View>
              <View style={styles.dashedLine} />
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <Image
              source={{
                uri: item.imageUrl || getProductImageUrl(item.name),
              }}
              style={styles.productImage}
              resizeMode="cover"
            />
            <View style={styles.info}>
              <Text style={styles.name} numberOfLines={1}>{item.name}</Text>
              <Text style={styles.price}>
                {item.unitPrice.toLocaleString()}đ
              </Text>
              <Text style={styles.subtotal}>
                Tạm tính: {item.subtotal.toLocaleString()}đ
              </Text>
            </View>

            {/* Cohesive Stepper capsule */}
            <View style={styles.qtyCapsule}>
              <TouchableOpacity
                style={styles.qtyCapsuleBtn}
                onPress={() => dispatch(decreaseItem(item.productId))}
              >
                <Ionicons name="remove" size={14} color="#721827" />
              </TouchableOpacity>
              <Text style={styles.qtyCapsuleText}>{item.quantity}</Text>
              <TouchableOpacity
                style={styles.qtyCapsuleBtn}
                onPress={() => dispatch(increaseItem(item.productId))}
              >
                <Ionicons name="add" size={14} color="#721827" />
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <Ionicons name="cart-outline" size={64} color="#C8BCAD" />
            <Text style={styles.emptyText}>Giỏ hàng của bạn đang trống.</Text>
            <TouchableOpacity
              style={styles.backToMenuBtn}
              onPress={() => navigation.navigate("CustomerMenu")}
            >
              <Text style={styles.backToMenuText}>Duyệt món ngay</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Styled Footer */}
      {cartItems.length > 0 && (
        <View style={styles.footer}>
          <View style={styles.footerTextCol}>
            <Text style={styles.footerTotalLabel}>Tổng số tiền</Text>
            <Text style={styles.footerTotalVal}>{totalAmount.toLocaleString()}đ</Text>
          </View>
          <TouchableOpacity
            style={[styles.checkoutBtn, submitting && { opacity: 0.7 }]}
            disabled={submitting}
            onPress={handleCheckout}
          >
            <Text style={styles.checkoutText}>
              {submitting ? "Đang xử lý..." : "Đặt đơn ngay"}
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#FFF" />
          </TouchableOpacity>
        </View>
      )}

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
            
            {/* Search Box */}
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
            
            {/* Search Box */}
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
            
            {/* Search Box */}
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
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    backgroundColor: "#721827",
    paddingHorizontal: 20,
    paddingVertical: 18,
    paddingTop: 56,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: "#721827",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  headerTitleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { color: "#FFF", fontWeight: "900", fontSize: 19 },
  badgeContainer: {
    backgroundColor: "#D4526A",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  badgeText: { color: "#FFF", fontSize: 11, fontWeight: "800" },
  subTitle: { color: "rgba(255, 255, 255, 0.72)", marginTop: 4, fontSize: 12.5, fontWeight: "500" },
  
  listContent: { padding: 14, paddingBottom: 120 },
  checkoutCard: {
    backgroundColor: "#FFF",
    borderRadius: 24,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#EBE3E4",
    shadowColor: "#721827",
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  checkoutTitle: {
    fontSize: 15,
    fontWeight: "900",
    color: "#721827",
    marginBottom: 14,
  },
  
  // Free ship styling
  freeShipBox: {
    backgroundColor: "#FCF9FA",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: "#E8DFE0",
    marginBottom: 18,
  },
  freeShipHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  freeShipText: { fontSize: 12.5, color: "#721827", fontWeight: "700" },
  freeShipTextActive: { color: "#1D7A46" },
  progressBarBg: { height: 6, backgroundColor: "#E8DFE0", borderRadius: 3, overflow: "hidden" },
  progressBarFill: { height: "100%", backgroundColor: "#D4526A", borderRadius: 3 },

  // Inputs styling
  inputContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  inputContainerMultiline: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  inputIcon: { marginRight: 8 },
  inputIconMultiline: { marginRight: 8, marginTop: 4 },
  input: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 13.5,
    color: "#2E2E2E",
    fontWeight: "600",
  },
  addressInput: {
    minHeight: 64,
    textAlignVertical: "top",
    paddingTop: 0,
  },
  noteInput: {
    minHeight: 52,
    textAlignVertical: "top",
    paddingTop: 0,
  },

  // Receipt invoice design
  invoicePanel: { marginTop: 10 },
  dashedLine: {
    height: 1,
    borderWidth: 1,
    borderColor: "#E8DFE0",
    borderStyle: "dashed",
    marginVertical: 8,
  },
  dashedLineSeparator: {
    height: 1,
    borderWidth: 1,
    borderColor: "#E8DFE0",
    borderStyle: "dashed",
    marginTop: 10,
    marginBottom: 6,
  },
  invoiceTitle: { fontSize: 13.5, fontWeight: "900", color: "#721827", marginBottom: 10, textAlign: "center" },
  invoiceRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  invoiceLabel: { color: "#7F7F7F", fontWeight: "600", fontSize: 13 },
  invoiceValue: { color: "#2E2E2E", fontWeight: "800", fontSize: 13 },
  invoiceTotalRow: { paddingVertical: 6 },
  invoiceTotalLabel: { fontSize: 14.5, fontWeight: "900", color: "#721827" },
  invoiceTotalValue: { fontSize: 16, fontWeight: "900", color: "#1D7A46" },

  // Cart list item card styling
  card: {
    backgroundColor: "#FFF",
    borderRadius: 20,
    padding: 12,
    marginBottom: 12,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#EBE3E4",
    shadowColor: "#721827",
    shadowOpacity: 0.04,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  productImage: {
    width: 68,
    height: 68,
    borderRadius: 14,
    marginRight: 12,
    backgroundColor: "#FCF9FA",
  },
  info: { flex: 1 },
  name: { fontSize: 14.5, fontWeight: "800", color: "#2E2E2E" },
  price: { marginTop: 2, color: "#8A8A8A", fontWeight: "700", fontSize: 12.5 },
  subtotal: {
    marginTop: 4,
    color: "#1D7A46",
    fontWeight: "800",
    fontSize: 12.5,
  },
  
  // Cohesive Stepper capsule
  qtyCapsule: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FAF0F1",
    borderRadius: 16,
    paddingHorizontal: 4,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: "#EAD6D8",
  },
  qtyCapsuleBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#FFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  qtyCapsuleText: { minWidth: 20, textAlign: "center", fontWeight: "900", color: "#721827", fontSize: 13 },

  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingVertical: 18,
    backgroundColor: "#FFF",
    borderTopWidth: 1,
    borderTopColor: "#EBE3E4",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    shadowColor: "#721827",
    shadowOpacity: 0.08,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: -6 },
    elevation: 10,
  },
  footerTextCol: { flexDirection: "column" },
  footerTotalLabel: { fontSize: 12, color: "#7F7F7F", fontWeight: "600" },
  footerTotalVal: { fontSize: 19, fontWeight: "900", color: "#1D7A46", marginTop: 2 },
  
  checkoutBtn: {
    backgroundColor: "#721827",
    borderRadius: 20,
    paddingVertical: 13,
    paddingHorizontal: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    shadowColor: "#721827",
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  checkoutText: { color: "#FFF", fontWeight: "900", fontSize: 14.5 },
  
  emptyWrap: { paddingTop: 80, alignItems: "center", gap: 14 },
  emptyText: { color: "#8A8A8A", fontWeight: "700", fontSize: 14 },
  backToMenuBtn: {
    backgroundColor: "#FCF9FA",
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 16,
    marginTop: 6,
  },
  backToMenuText: { color: "#721827", fontWeight: "800", fontSize: 13.5 },
  selectorLabelContainer: {
    marginTop: 10,
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  fieldLabel: {
    fontSize: 12,
    color: "#7F7F7F",
    fontWeight: "700",
  },
  pickerContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginBottom: 12,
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
  },
  paymentSelectionRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  paymentOptionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1.5,
    borderColor: "#721827",
    borderRadius: 14,
    paddingVertical: 12,
    backgroundColor: "#FFF",
  },
  paymentOptionBtnActive: {
    backgroundColor: "#721827",
    borderColor: "#721827",
  },
  paymentOptionText: {
    fontSize: 13.5,
    color: "#721827",
    fontWeight: "700",
  },
  paymentOptionTextActive: {
    color: "#FFF",
    fontWeight: "800",
  },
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
  modalOption: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#EBE3E4",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: 8,
    backgroundColor: "#FCF9FA",
  },
  modalOptionActive: {
    borderColor: "#721827",
    backgroundColor: "#FDF0F2",
  },
  modalOptionText: {
    fontSize: 13.5,
    color: "#2C2C2C",
    fontWeight: "600",
  },
  modalOptionTextActive: {
    color: "#721827",
    fontWeight: "800",
  },
  cancelModalBtn: {
    marginTop: 12,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: "#721827",
  },
  cancelModalText: {
    fontWeight: "bold",
    color: "#FFFFFF",
    fontSize: 14,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F5F5F5",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#EBEBEB",
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 14,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: "#2E2E2E",
    paddingVertical: 4,
    fontWeight: "600",
  },
  noResultText: {
    textAlign: "center",
    color: "#8A8A8A",
    fontSize: 13,
    marginVertical: 12,
    fontWeight: "600",
  },
});

