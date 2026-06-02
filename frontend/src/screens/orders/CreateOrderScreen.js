import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  TextInput,
  ScrollView,
} from "react-native";
import { useSelector, useDispatch } from "react-redux";
import { fetchProducts } from "../../store/productSlice";
import { placeOrder } from "../../store/orderSlice";
import { fetchTables } from "../../store/tableSlice";
import { getRoleKey } from "../../utils/userDisplay";
import { Ionicons } from "@expo/vector-icons";

export default function CreateOrderScreen({ navigation, route }) {
  const dispatch = useDispatch();
  const products = useSelector((state) =>
    state.products.list.filter((p) => p.isAvailable),
  );
  const tables = useSelector((state) => state.tables.list);
  const userRole = useSelector((state) => state.auth.user?.role);
  const role = getRoleKey(userRole);

  const [cart, setCart] = useState({}); // { productId: quantity }
  const [note, setNote] = useState("");
  const [selectedTableId, setSelectedTableId] = useState(
    route?.params?.tableId || null,
  );

  // Dynamic header styling to match Wine Red theme
  useEffect(() => {
    navigation.setOptions({
      headerStyle: { backgroundColor: "#721827" },
      headerTintColor: "#FFFFFF",
      headerTitleStyle: { fontWeight: "bold", fontSize: 16 },
      headerShadowVisible: false,
    });
  }, [navigation]);

  useEffect(() => {
    dispatch(fetchProducts());
    dispatch(fetchTables());
  }, []);

  useEffect(() => {
    if (route?.params?.tableId) {
      setSelectedTableId(route.params.tableId);
    }
  }, [route?.params?.tableId]);

  const addToCart = (productId) => {
    setCart((prev) => ({ ...prev, [productId]: (prev[productId] || 0) + 1 }));
  };

  const removeFromCart = (productId) => {
    setCart((prev) => {
      const updated = { ...prev };
      if (updated[productId] > 1) updated[productId]--;
      else delete updated[productId];
      return updated;
    });
  };

  const getTotal = () => {
    return Object.entries(cart).reduce((sum, [id, qty]) => {
      const product = products.find((p) => p.id === parseInt(id));
      return sum + (product?.price || 0) * qty;
    }, 0);
  };

  const handleSubmit = async () => {
    const items = Object.entries(cart).map(([productId, quantity]) => ({
      productId: parseInt(productId),
      quantity,
    }));

    if (items.length === 0) {
      Alert.alert("Lỗi", "Vui lòng chọn ít nhất 1 món");
      return;
    }

    const isStaffFlow =
      role === "ADMIN" || role === "MANAGER" || role === "STAFF";
    if (isStaffFlow && !selectedTableId) {
      Alert.alert("Lỗi", "Vui lòng chọn bàn trước khi tạo đơn");
      return;
    }

    try {
      await dispatch(
        placeOrder({ items, note, tableId: selectedTableId }),
      ).unwrap();
      dispatch(fetchTables());
      Alert.alert("Thành công", "Đã tạo đơn hàng thành công!", [
        { text: "Đồng ý", onPress: () => navigation.goBack() },
      ]);
    } catch (error) {
      Alert.alert("Lỗi", error.message || "Không thể tạo đơn hàng");
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={products}
        keyExtractor={(item) => item.id.toString()}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.productCard}>
            {/* Cafe Avatar and Details */}
            <View style={styles.productDetailsContainer}>
              <View style={styles.productAvatarCircle}>
                <Ionicons name="cafe-outline" size={18} color="#8C1D31" />
              </View>
              <View style={styles.productInfoCol}>
                <Text style={styles.productName} numberOfLines={2}>
                  {item.name}
                </Text>
                <Text style={styles.productPrice}>
                  {item.price?.toLocaleString()}đ
                </Text>
              </View>
            </View>

            {/* Qty Controls */}
            <View style={styles.qtyControlWrapper}>
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.qtyBtn}
                onPress={() => removeFromCart(item.id)}
              >
                <Ionicons name="remove" size={14} color="#8C1D31" />
              </TouchableOpacity>
              <Text style={styles.qtyText}>{cart[item.id] || 0}</Text>
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.qtyBtn}
                onPress={() => addToCart(item.id)}
              >
                <Ionicons name="add" size={14} color="#8C1D31" />
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListFooterComponent={
          <View style={styles.footerContainer}>

            {/* Table Selection Section */}
            {(role === "ADMIN" || role === "MANAGER" || role === "STAFF") && (
              <View style={styles.sectionCard}>
                <View style={styles.sectionHeader}>
                  <Ionicons name="grid-outline" size={16} color="#721827" />
                  <Text style={styles.sectionTitle}>Chọn bàn phục vụ</Text>
                </View>

                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tableChipsScroll}>
                  {tables.map((table) => {
                    const disabled = table.status !== "EMPTY";
                    const selected = selectedTableId === table.id;
                    return (
                      <TouchableOpacity
                        key={table.id}
                        activeOpacity={0.8}
                        style={[
                          styles.tableChip,
                          selected && styles.tableChipSelected,
                          disabled && styles.tableChipDisabled,
                        ]}
                        onPress={() => !disabled && setSelectedTableId(table.id)}
                        disabled={disabled}
                      >
                        <Text
                          style={[
                            styles.tableChipText,
                            selected && styles.tableChipTextSelected,
                            disabled && styles.tableChipTextDisabled,
                          ]}
                        >
                          {table.tableName}
                        </Text>
                        <View style={styles.tableChipStatusRow}>
                          <View style={[
                            styles.statusDot,
                            { backgroundColor: disabled ? "#E53935" : "#4CAF50" }
                          ]} />
                          <Text style={[
                            styles.tableChipMeta,
                            selected && styles.tableChipMetaSelected,
                          ]}>
                            {disabled ? "Có khách" : "Trống"}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* Note Input Section */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeader}>
                <Ionicons name="create-outline" size={16} color="#721827" />
                <Text style={styles.sectionTitle}>Ghi chú đơn hàng</Text>
              </View>
              <TextInput
                style={styles.noteInput}
                placeholder="Ví dụ: Ít đường, nhiều đá, mang đi..."
                placeholderTextColor="#8A8A8A"
                value={note}
                onChangeText={setNote}
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Total breakdown block */}
            <View style={styles.totalCostCard}>
              <Text style={styles.totalCostLabel}>Tạm tính đơn hàng</Text>
              <Text style={styles.totalCostValue}>
                {getTotal().toLocaleString()}đ
              </Text>
            </View>

            {/* Confirm Place Order Button */}
            <TouchableOpacity
              activeOpacity={0.9}
              style={styles.submitBtn}
              onPress={handleSubmit}
            >
              <Ionicons name="checkmark-circle-outline" size={20} color="#fff" />
              <Text style={styles.submitText}>Xác nhận đặt hàng</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#FAF8F9"
  },
  listContent: {
    padding: 16
  },

  // Product Card Layout
  productCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    marginBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#EBE3E4",
    shadowColor: "#721827",
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  productDetailsContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 10,
  },
  productAvatarCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#FAF0F1",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  productInfoCol: {
    flex: 1
  },
  productName: {
    fontSize: 14,
    fontWeight: "800",
    color: "#2E2E2E",
    lineHeight: 18,
  },
  productPrice: {
    fontSize: 13,
    color: "#8C1D31",
    fontWeight: "700",
    marginTop: 3,
  },

  // Qty Controls
  qtyControlWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FAF0F1",
    borderRadius: 15,
    padding: 3,
  },
  qtyBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#EBE3E4",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  qtyText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#721827",
    paddingHorizontal: 8,
    minWidth: 26,
    textAlign: "center",
  },

  // Footer
  footerContainer: {
    marginTop: 10,
    paddingBottom: 30,
  },
  sectionCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: "#EBE3E4",
    shadowColor: "#721827",
    shadowOpacity: 0.03,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 13.5,
    fontWeight: "900",
    color: "#721827",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },

  // Table chips scrolling
  tableChipsScroll: {
    paddingVertical: 4,
    gap: 8,
  },
  tableChip: {
    borderWidth: 1,
    borderColor: "#EBE3E4",
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    minWidth: 95,
  },
  tableChipSelected: {
    backgroundColor: "#8C1D31",
    borderColor: "#8C1D31",
  },
  tableChipDisabled: {
    opacity: 0.45,
    backgroundColor: "#FAF8F9",
  },
  tableChipText: {
    color: "#2E2E2E",
    fontWeight: "800",
    fontSize: 13,
  },
  tableChipTextSelected: {
    color: "#FFFFFF"
  },
  tableChipTextDisabled: {
    color: "#8A8A8A",
  },
  tableChipStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  tableChipMeta: {
    fontSize: 10.5,
    color: "#8A8A8A",
    fontWeight: "700",
  },
  tableChipMetaSelected: {
    color: "#FAF0F1",
  },

  // Inputs
  noteInput: {
    backgroundColor: "#FAF8F9",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1.5,
    borderColor: "#EBE3E4",
    fontSize: 13,
    color: "#2E2E2E",
    fontWeight: "600",
    minHeight: 70,
    textAlignVertical: "top",
  },

  // Total Cost Card
  totalCostCard: {
    backgroundColor: "#721827",
    borderRadius: 20,
    padding: 18,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    shadowColor: "#721827",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    marginBottom: 14,
  },
  totalCostLabel: {
    color: "#F5D6DC",
    fontSize: 13.5,
    fontWeight: "800",
  },
  totalCostValue: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "900",
  },

  // Submit Button
  submitBtn: {
    backgroundColor: "#8C1D31",
    borderRadius: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: "#8C1D31",
    shadowOpacity: 0.15,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
    marginBottom: 20,
  },
  submitText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "900"
  },
});
