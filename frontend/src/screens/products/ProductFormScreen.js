import React, { useState, useEffect, useMemo } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Switch,
  Image,
  ActivityIndicator,
} from "react-native";
import { useDispatch, useSelector } from "react-redux";
import { addProduct, editProduct, fetchProducts } from "../../store/productSlice";
import { getProductImageUrl } from "../../utils/productImage";
import { Ionicons } from "@expo/vector-icons";

export default function ProductFormScreen({ route, navigation }) {
  const dispatch = useDispatch();
  const existing = route.params?.product;
  const products = useSelector((state) => state.products.list || []);

  const [name, setName] = useState(existing?.name || "");
  const [price, setPrice] = useState(existing?.price?.toString() || "");
  const [description, setDescription] = useState(existing?.description || "");
  const [imageUrl, setImageUrl] = useState(existing?.imageUrl || "");
  const [categoryId, setCategoryId] = useState(
    existing?.categoryId?.toString() || "1",
  );
  const [isAvailable, setIsAvailable] = useState(existing?.isAvailable ?? true);
  const [loading, setLoading] = useState(false);
  const [focusedInput, setFocusedInput] = useState(null);

  // Set navigation header dynamically
  useEffect(() => {
    navigation.setOptions({
      title: existing ? "Chỉnh sửa sản phẩm" : "Thêm sản phẩm mới",
      headerStyle: { backgroundColor: "#721827" },
      headerTintColor: "#FFFFFF",
      headerTitleStyle: { fontWeight: "bold", fontSize: 16 },
      headerShadowVisible: false,
    });
  }, [navigation, existing]);

  // Load products if not available to extract categories
  useEffect(() => {
    if (products.length === 0) {
      dispatch(fetchProducts());
    }
  }, [dispatch, products.length]);

  // Dynamically extract categories from current products list in store
  const categories = useMemo(() => {
    const map = new Map();
    products.forEach((p) => {
      if (p.categoryId && p.categoryName) {
        map.set(p.categoryId, p.categoryName);
      }
    });
    // Fallback default categories
    if (map.size === 0) {
      map.set(1, "Cà phê");
      map.set(2, "Trà");
      map.set(3, "Trà sữa");
      map.set(4, "Đá xay");
      map.set(5, "Đồ ăn vặt / Bánh");
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [products]);

  const handleSave = async () => {
    if (!name.trim() || !price.trim()) {
      Alert.alert("Lỗi", "Vui lòng nhập tên và giá sản phẩm");
      return;
    }

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert("Lỗi", "Giá sản phẩm phải là số dương");
      return;
    }

    const data = {
      name: name.trim(),
      description: description.trim(),
      imageUrl: imageUrl.trim() || null,
      price: priceNum,
      categoryId: parseInt(categoryId),
      isAvailable,
    };

    setLoading(true);
    try {
      if (existing) {
        await dispatch(editProduct({ id: existing.id, data })).unwrap();
        Alert.alert("Thành công", "Đã cập nhật sản phẩm");
      } else {
        await dispatch(addProduct(data)).unwrap();
        Alert.alert("Thành công", "Đã thêm sản phẩm mới");
      }
      navigation.goBack();
    } catch (error) {
      Alert.alert("Lỗi", error.message || "Có lỗi xảy ra");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.formCard}>
        {/* Product Name */}
        <Text style={styles.label}>Tên sản phẩm *</Text>
        <TextInput
          style={[styles.input, focusedInput === "name" && styles.inputFocused]}
          value={name}
          onChangeText={setName}
          placeholder="VD: Cà phê sữa đá"
          placeholderTextColor="#8A8A8A"
          onFocus={() => setFocusedInput("name")}
          onBlur={() => setFocusedInput(null)}
        />

        {/* Product Price */}
        <Text style={styles.label}>Giá sản phẩm (VNĐ) *</Text>
        <TextInput
          style={[styles.input, focusedInput === "price" && styles.inputFocused]}
          value={price}
          onChangeText={setPrice}
          keyboardType="numeric"
          placeholder="VD: 35000"
          placeholderTextColor="#8A8A8A"
          onFocus={() => setFocusedInput("price")}
          onBlur={() => setFocusedInput(null)}
        />

        {/* Category Chips Selector */}
        <Text style={styles.label}>Danh mục sản phẩm *</Text>
        <View style={styles.chipGrid}>
          {categories.map((cat) => {
            const isSelected = categoryId === cat.id.toString();
            return (
              <TouchableOpacity
                key={cat.id}
                style={[
                  styles.categoryChip,
                  isSelected && styles.categoryChipActive,
                ]}
                onPress={() => setCategoryId(cat.id.toString())}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    isSelected && styles.categoryChipTextActive,
                  ]}
                >
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Description */}
        <Text style={styles.label}>Mô tả sản phẩm</Text>
        <TextInput
          style={[
            styles.input,
            styles.textArea,
            focusedInput === "description" && styles.inputFocused,
          ]}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          placeholder="Hương vị thơm ngon đậm đà..."
          placeholderTextColor="#8A8A8A"
          onFocus={() => setFocusedInput("description")}
          onBlur={() => setFocusedInput(null)}
        />

        {/* Image URL */}
        <Text style={styles.label}>URL hình ảnh</Text>
        <TextInput
          style={[styles.input, focusedInput === "imageUrl" && styles.inputFocused]}
          value={imageUrl}
          onChangeText={setImageUrl}
          autoCapitalize="none"
          placeholder="https://images.unsplash.com/..."
          placeholderTextColor="#8A8A8A"
          onFocus={() => setFocusedInput("imageUrl")}
          onBlur={() => setFocusedInput(null)}
        />

        {/* Available Switch */}
        <View style={styles.switchRow}>
          <View>
            <Text style={styles.switchLabel}>Còn hàng / Đang bán</Text>
            <Text style={styles.switchSubLabel}>
              Hiển thị món này cho khách gọi món
            </Text>
          </View>
          <Switch
            value={isAvailable}
            onValueChange={setIsAvailable}
            trackColor={{ false: "#D1C7C8", true: "#8C1D31" }}
            thumbColor={isAvailable ? "#FFF" : "#F4F3F4"}
          />
        </View>
      </View>

      {/* Real-time Mockup Preview Card */}
      <Text style={styles.previewTitle}>Xem trước hiển thị (Mockup)</Text>
      <View style={styles.previewCard}>
        <Image
          source={{
            uri: imageUrl.trim() || getProductImageUrl(name),
          }}
          style={styles.previewCardImage}
          resizeMode="cover"
        />
        <View style={styles.previewCardInfo}>
          <Text style={styles.previewCardName}>{name || "Tên sản phẩm"}</Text>
          <Text style={styles.previewCardCategory}>
            {categories.find((c) => c.id.toString() === categoryId)?.name || "Danh mục"}
          </Text>
          <Text style={styles.previewCardPrice}>
            {price && !isNaN(parseFloat(price))
              ? parseFloat(price).toLocaleString() + "đ"
              : "0đ"}
          </Text>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: isAvailable ? "#E6F4EA" : "#FCE8E6" },
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  { backgroundColor: isAvailable ? "#137333" : "#C5221F" },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: isAvailable ? "#137333" : "#C5221F" },
                ]}
              >
                {isAvailable ? "Còn hàng" : "Hết hàng"}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Action Button */}
      <TouchableOpacity
        style={[styles.saveBtn, loading && styles.saveBtnDisabled]}
        onPress={handleSave}
        disabled={loading}
        activeOpacity={0.8}
      >
        {loading ? (
          <ActivityIndicator color="#FFF" size="small" />
        ) : (
          <>
            <Ionicons name="checkmark-circle-outline" size={20} color="#FFF" style={styles.saveIcon} />
            <Text style={styles.saveBtnText}>
              {existing ? "Cập Nhật Sản Phẩm" : "Thêm Sản Phẩm Mới"}
            </Text>
          </>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAF8F9" },
  scrollContent: { padding: 16, paddingBottom: 40 },
  formCard: {
    backgroundColor: "#FFF",
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: "#EBE3E4",
    elevation: 3,
    shadowColor: "#721827",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: "bold",
    color: "#721827",
    marginBottom: 6,
    marginTop: 14,
  },
  input: {
    backgroundColor: "#FAF8F9",
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14.5,
    color: "#2E2E2E",
    borderWidth: 1.5,
    borderColor: "#EBE3E4",
  },
  inputFocused: {
    borderColor: "#8C1D31",
    backgroundColor: "#FFF",
  },
  textArea: {
    height: 80,
    textAlignVertical: "top",
  },
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 4,
    marginBottom: 6,
  },
  categoryChip: {
    backgroundColor: "#FAF8F9",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: "#EBE3E4",
  },
  categoryChipActive: {
    backgroundColor: "#8C1D31",
    borderColor: "#8C1D31",
  },
  categoryChipText: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#721827",
  },
  categoryChipTextActive: {
    color: "#FFF",
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: "#F4EFF0",
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#2E2E2E",
  },
  switchSubLabel: {
    fontSize: 11.5,
    color: "#8A8A8A",
    marginTop: 2,
  },
  previewTitle: {
    fontSize: 14.5,
    fontWeight: "bold",
    color: "#721827",
    marginTop: 24,
    marginBottom: 10,
    marginLeft: 4,
  },
  previewCard: {
    flexDirection: "row",
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 12,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#EBE3E4",
    elevation: 2,
    shadowColor: "#721827",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
  },
  previewCardImage: {
    width: 72,
    height: 72,
    borderRadius: 12,
    backgroundColor: "#F4EFF0",
  },
  previewCardInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center",
  },
  previewCardName: {
    fontSize: 14.5,
    fontWeight: "bold",
    color: "#2E2E2E",
  },
  previewCardCategory: {
    fontSize: 11,
    color: "#8A8A8A",
    marginTop: 1,
  },
  previewCardPrice: {
    fontSize: 13.5,
    fontWeight: "bold",
    color: "#8C1D31",
    marginTop: 3,
  },
  statusRow: {
    flexDirection: "row",
    marginTop: 4,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },
  statusDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginRight: 4,
  },
  statusText: {
    fontSize: 9.5,
    fontWeight: "bold",
  },
  saveBtn: {
    flexDirection: "row",
    backgroundColor: "#8C1D31",
    borderRadius: 12,
    padding: 14,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  saveBtnDisabled: {
    backgroundColor: "#D1C7C8",
  },
  saveIcon: {
    marginRight: 8,
  },
  saveBtnText: { color: "#FFF", fontSize: 15, fontWeight: "bold" },
});
