import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Image,
  TextInput,
  Platform,
} from "react-native";
import { useSelector, useDispatch } from "react-redux";
import { fetchProducts, removeProduct } from "../../store/productSlice";
import { logoutUser } from "../../store/authSlice";
import { getProductImageUrl } from "../../utils/productImage";
import { Ionicons } from "@expo/vector-icons";
import {
  getDisplayName,
  getRoleKey,
  getRoleLabel,
} from "../../utils/userDisplay";

export default function ProductListScreen({ navigation }) {
  const dispatch = useDispatch();
  const { list: products, loading } = useSelector((state) => state.products);
  const { user } = useSelector((state) => state.auth);
  
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");

  useEffect(() => {
    navigation.setOptions({
      headerShown: false,
    });
  }, [navigation]);

  useEffect(() => {
    dispatch(fetchProducts());
  }, [dispatch]);

  const roleKey = getRoleKey(user?.role) || user?.role;
  const isManagerOrAdmin = roleKey === "ADMIN" || roleKey === "MANAGER";

  const categories = useMemo(() => {
    const list = ["ALL"];
    products.forEach((p) => {
      if (p.categoryName && !list.includes(p.categoryName)) {
        list.push(p.categoryName);
      }
    });
    return list;
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchSearch = p.name
        .toLowerCase()
        .includes(searchQuery.toLowerCase().trim());
      const matchCategory =
        selectedCategory === "ALL" || p.categoryName === selectedCategory;
      return matchSearch && matchCategory;
    });
  }, [products, searchQuery, selectedCategory]);

  const handleDelete = (id, name) => {
    Alert.alert("Xác nhận", `Xóa "${name}"?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xóa",
        style: "destructive",
        onPress: () => dispatch(removeProduct(id)),
      },
    ]);
  };

  if (loading)
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#8C1D31" />
      </View>
    );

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

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={20} color="#8A8A8A" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Tìm kiếm món uống..."
            placeholderTextColor="#8A8A8A"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")} activeOpacity={0.7}>
              <Ionicons name="close-circle" size={18} color="#8A8A8A" style={styles.clearIcon} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Category Selection List */}
      <View style={styles.categoryContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={categories}
          keyExtractor={(item) => item}
          contentContainerStyle={styles.categoryList}
          renderItem={({ item }) => {
            const isActive = selectedCategory === item;
            let emoji = "✨";
            if (item === "ALL") emoji = "🍽️";
            else if (item.toLowerCase().includes("trà sữa")) emoji = "🧋";
            else if (item.toLowerCase().includes("cà phê") || item.toLowerCase().includes("cafe")) emoji = "☕";
            else if (item.toLowerCase().includes("trà")) emoji = "🍵";
            else if (item.toLowerCase().includes("bánh")) emoji = "🍰";
            else if (item.toLowerCase().includes("nước ép") || item.toLowerCase().includes("sinh tố")) emoji = "🥤";

            return (
              <TouchableOpacity
                style={[
                  styles.categoryChip,
                  isActive && styles.categoryChipActive,
                ]}
                onPress={() => setSelectedCategory(item)}
                activeOpacity={0.8}
              >
                <Text style={styles.categoryEmoji}>{emoji}</Text>
                <Text
                  style={[
                    styles.categoryText,
                    isActive && styles.categoryTextActive,
                  ]}
                >
                  {item === "ALL" ? "Tất cả" : item}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      {/* Products List */}
      <FlatList
        data={filteredProducts}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="cafe-outline" size={48} color="#8A8A8A" />
            <Text style={styles.emptyText}>Không tìm thấy sản phẩm nào.</Text>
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
            <View style={styles.cardInfo}>
              <Text style={styles.productName}>{item.name}</Text>
              <Text style={styles.categoryName}>{item.categoryName}</Text>
              <Text style={styles.price}>{item.price?.toLocaleString()}đ</Text>
              <View style={styles.statusRow}>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: item.isAvailable ? "#E6F4EA" : "#FCE8E6" }
                ]}>
                  <View style={[
                    styles.statusDot,
                    { backgroundColor: item.isAvailable ? "#137333" : "#C5221F" }
                  ]} />
                  <Text style={[
                    styles.statusText,
                    { color: item.isAvailable ? "#137333" : "#C5221F" }
                  ]}>
                    {item.isAvailable ? "Còn hàng" : "Hết hàng"}
                  </Text>
                </View>
              </View>
            </View>

            {isManagerOrAdmin && (
              <View style={styles.actions}>
                <TouchableOpacity
                  style={[styles.actionButton, styles.editButton]}
                  onPress={() =>
                    navigation.navigate("ProductForm", { product: item })
                  }
                  activeOpacity={0.7}
                >
                  <Ionicons name="pencil" size={16} color="#8C1D31" />
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, styles.deleteButton]}
                  onPress={() => handleDelete(item.id, item.name)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="trash-outline" size={16} color="#C5221F" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      />

      {/* Floating Add Product Button for Admin/Manager */}
      {isManagerOrAdmin && (
        <TouchableOpacity
          style={styles.fab}
          onPress={() => navigation.navigate("ProductForm", { product: null })}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={28} color="#FFF" />
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FAF8F9" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "#FAF8F9" },
  headerTop: {
    backgroundColor: "#721827",
    paddingHorizontal: 20,
    paddingVertical: 10,
    paddingTop: Platform.OS === "ios" ? 56 : 36,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    overflow: "hidden",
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
  searchContainer: {
    backgroundColor: "#721827",
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    shadowColor: "#721827",
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  searchIcon: { marginRight: 8 },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: "#2E2E2E",
    paddingVertical: 8,
  },
  clearIcon: { marginLeft: 8 },
  categoryContainer: {
    paddingVertical: 12,
    backgroundColor: "#FAF8F9",
  },
  categoryList: {
    paddingHorizontal: 16,
    gap: 8,
  },
  categoryChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: "#EBE3E4",
    marginRight: 8,
    elevation: 1,
    shadowColor: "#721827",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 2,
  },
  categoryChipActive: {
    backgroundColor: "#8C1D31",
    borderColor: "#8C1D31",
  },
  categoryEmoji: {
    fontSize: 14,
    marginRight: 6,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#721827",
  },
  categoryTextActive: {
    color: "#FFF",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 80, // Space for FAB
  },
  emptyContainer: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 40,
  },
  emptyText: {
    color: "#8A8A8A",
    fontSize: 14,
    marginTop: 10,
  },
  card: {
    flexDirection: "row",
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 12,
    marginBottom: 12,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "#EBE3E4",
    elevation: 2,
    shadowColor: "#721827",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
  },
  productImage: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: "#F4EFF0",
  },
  cardInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: "center",
  },
  productName: {
    fontSize: 15.5,
    fontWeight: "bold",
    color: "#2E2E2E",
  },
  categoryName: {
    fontSize: 11.5,
    color: "#8A8A8A",
    marginTop: 2,
  },
  price: {
    fontSize: 15,
    fontWeight: "bold",
    color: "#8C1D31",
    marginTop: 4,
  },
  statusRow: {
    flexDirection: "row",
    marginTop: 6,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: "bold",
  },
  actions: {
    flexDirection: "column",
    justifyContent: "space-between",
    alignItems: "center",
    height: 80,
    paddingLeft: 8,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
  },
  editButton: {
    backgroundColor: "#FCF6F7",
    borderColor: "#F5D6DC",
  },
  deleteButton: {
    backgroundColor: "#FCE8E6",
    borderColor: "#FAD2CF",
  },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#8C1D31",
    alignItems: "center",
    justifyContent: "center",
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
});
