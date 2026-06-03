import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
  Modal,
  Image,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { fetchProducts } from "../../store/productSlice";
import { logoutUser } from "../../store/authSlice";
import { setItemQuantity } from "../../store/cartSlice";
import { getProductImageUrl } from "../../utils/productImage";

export default function CustomerScreen({ navigation }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const { list: products, loading } = useSelector((state) => state.products);
  const cart = useSelector((state) => state.cart.items);
  const [query, setQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [menuOpen, setMenuOpen] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);

  useEffect(() => {
    dispatch(fetchProducts());
  }, [dispatch]);

  const availableProducts = useMemo(
    () => products.filter((p) => p.isAvailable),
    [products],
  );

  const categories = useMemo(() => {
    const names = [...new Set(availableProducts.map((p) => p.categoryName))];
    return ["ALL", ...names];
  }, [availableProducts]);

  const filteredProducts = useMemo(() => {
    return availableProducts.filter((p) => {
      const matchedCategory =
        selectedCategory === "ALL" || p.categoryName === selectedCategory;
      const matchedQuery = p.name
        .toLowerCase()
        .includes(query.trim().toLowerCase());
      return matchedCategory && matchedQuery;
    });
  }, [availableProducts, selectedCategory, query]);

  const visibleProductCount = filteredProducts.length;
  const categoryLabel =
    selectedCategory === "ALL" ? "Tất cả" : selectedCategory;
  const userMenuTitle = user ? "Tài khoản của bạn" : "Chào mừng bạn";
  const userMenuSubtitle = user
    ? "Quản lý phiên đăng nhập"
    : "Đăng nhập để đặt món nhanh hơn";

  const closeUserMenu = () => setMenuOpen(false);
  const openAuthScreen = (screen) => {
    closeUserMenu();
    navigation.navigate("Auth", { screen });
  };

  const userMenuItems = user
    ? [
        {
          id: "logout",
          iconName: "log-out-outline",
          iconColor: "#fff",
          iconBackgroundStyle: styles.dropdownItemIcon,
          containerStyle: [styles.dropdownItem, styles.dropdownDangerItem],
          title: "Đăng xuất",
          description: "Thoát khỏi tài khoản hiện tại",
          titleStyle: styles.dropdownPrimaryText,
          descriptionStyle: styles.dropdownMetaLight,
          onPress: () => {
            closeUserMenu();
            dispatch(logoutUser());
          },
        },
      ]
    : [
        {
          id: "login",
          iconName: "log-in-outline",
          iconColor: "#fff",
          iconBackgroundStyle: styles.dropdownItemIcon,
          containerStyle: [styles.dropdownItem, styles.dropdownPrimaryItem],
          title: "Đăng nhập",
          description: null,
          titleStyle: styles.dropdownPrimaryText,
          descriptionStyle: null,
          onPress: () => openAuthScreen("Login"),
        },
        {
          id: "register",
          iconName: "person-add-outline",
          iconColor: "#8C1D31",
          iconBackgroundStyle: [
            styles.dropdownItemIcon,
            styles.dropdownItemIconLight,
          ],
          containerStyle: styles.dropdownItem,
          title: "Đăng ký",
          description: "Tạo tài khoản mới",
          titleStyle: styles.dropdownText,
          descriptionStyle: styles.dropdownMeta,
          onPress: () => openAuthScreen("Register"),
        },
      ];

  const updateQuantity = (productId, delta) => {
    const current = cart[productId] || 0;
    const next = Math.max(0, current + delta);
    dispatch(setItemQuantity({ productId, quantity: next }));
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#721827" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.bgGlowTop} />
      <View style={styles.bgGlowBottom} />
      
      {/* 1. Header & Welcome Area */}
      <View style={styles.headerContainer}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextBlock}>
            <Text style={styles.welcomeText}>Chào bạn mến,</Text>
            <Text style={styles.userNameText}>
              {user ? (user.fullName || user.username || "Khách hàng") : "Ghé Coffee House nhé"} 👋
            </Text>
          </View>
          <TouchableOpacity
            style={styles.profileBtn}
            onPress={() => setMenuOpen((prev) => !prev)}
          >
            <View style={styles.avatarCircle}>
              {user ? (
                <Text style={styles.avatarLetter}>
                  {(user.fullName || user.username || "K").charAt(0).toUpperCase()}
                </Text>
              ) : (
                <Ionicons name="person-outline" size={20} color="#721827" />
              )}
            </View>
          </TouchableOpacity>
        </View>

        {/* Loyalty Card */}
        <View style={styles.loyaltyCard}>
          <View style={styles.loyaltyInfo}>
            <View style={styles.loyaltyBadgeRow}>
              <Ionicons name="ribbon" size={16} color="#D4526A" />
              <Text style={styles.loyaltyBadgeText}>
                {user ? "Thành viên Vàng" : "Khách hàng mới"}
              </Text>
            </View>
            <Text style={styles.loyaltyPoints}>
              {user ? "120 điểm • ⭐️ Cấp 5" : "Đăng nhập để nhận điểm 🎁"}
            </Text>
          </View>
          <View style={styles.loyaltyPromo}>
            <Text style={styles.loyaltyPromoText}>HELLO30</Text>
            <Text style={styles.loyaltyPromoSub}>Mã giảm 30%</Text>
          </View>
        </View>
      </View>

      {/* User Dropdown Menu Modal */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
      >
        <TouchableOpacity
          style={styles.userModalBackdrop}
          activeOpacity={1}
          onPress={closeUserMenu}
        >
          <TouchableOpacity
            style={styles.dropdownMenu}
            activeOpacity={1}
            onPress={() => {}}
          >
            <View style={styles.dropdownHeader}>
              <Text style={styles.dropdownTitle}>{userMenuTitle}</Text>
              <Text style={styles.dropdownSubtitle}>{userMenuSubtitle}</Text>
            </View>
            {userMenuItems.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={item.containerStyle}
                onPress={item.onPress}
              >
                <View style={item.iconBackgroundStyle}>
                  <Ionicons
                    name={item.iconName}
                    size={16}
                    color={item.iconColor}
                  />
                </View>
                <View style={styles.dropdownItemBody}>
                  <Text style={item.titleStyle}>{item.title}</Text>
                  {!!item.description && (
                    <Text style={item.descriptionStyle}>
                      {item.description}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            ))}
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* 2. Search Input & Filter Button */}
      <View style={styles.searchContainer}>
        <View style={styles.searchRow}>
          <View style={styles.searchInner}>
            <Ionicons name="search" size={18} color="#8A8A8A" style={styles.searchIcon} />
            <TextInput
              placeholder="Tìm món ngon uống gì hôm nay..."
              placeholderTextColor="#8A8A8A"
              value={query}
              onChangeText={setQuery}
              style={styles.searchInput}
            />
            {query.length > 0 && (
              <TouchableOpacity onPress={() => setQuery("")} style={styles.clearBtn}>
                <Ionicons name="close-circle" size={18} color="#8A8A8A" />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={[styles.filterBtn, selectedCategory !== "ALL" && styles.filterBtnActive]}
            onPress={() => setCategoryMenuOpen(true)}
            activeOpacity={0.8}
          >
            <Ionicons
              name={selectedCategory === "ALL" ? "funnel-outline" : "funnel"}
              size={20}
              color={selectedCategory === "ALL" ? "#721827" : "#FFF"}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Category Filter Bottom Sheet Modal */}
      <Modal
        visible={categoryMenuOpen}
        transparent
        animationType="slide"
        onRequestClose={() => setCategoryMenuOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalBackdrop}
          activeOpacity={1}
          onPress={() => setCategoryMenuOpen(false)}
        >
          <View style={styles.bottomSheet}>
            <View style={styles.bottomSheetHeader}>
              <Text style={styles.bottomSheetTitle}>Danh mục món ăn</Text>
              <TouchableOpacity onPress={() => setCategoryMenuOpen(false)}>
                <Ionicons name="close" size={22} color="#2E2E2E" />
              </TouchableOpacity>
            </View>
            <View style={styles.bottomSheetContent}>
              {categories.map((item) => {
                const isActive = selectedCategory === item;
                let emoji = "✨";
                if (item === "ALL") emoji = "🍽️";
                else if (item.toLowerCase().includes("trà sữa")) emoji = "🧋";
                else if (item.toLowerCase().includes("cà phê") || item.toLowerCase().includes("cafe")) emoji = "☕";
                else if (item.toLowerCase().includes("trà")) emoji = "🍵";
                else if (item.toLowerCase().includes("bánh")) emoji = "🍰";
                else if (item.toLowerCase().includes("nước ép") || item.toLowerCase().includes("sinh tố")) emoji = "🥤";

                const displayLabel = item === "ALL" ? "Tất cả danh mục" : item;

                return (
                  <TouchableOpacity
                    key={item}
                    style={[
                      styles.modalCategoryItem,
                      isActive && styles.modalCategoryItemActive,
                    ]}
                    onPress={() => {
                      setSelectedCategory(item);
                      setCategoryMenuOpen(false);
                    }}
                    activeOpacity={0.7}
                  >
                    <View style={styles.modalCategoryLeft}>
                      <Text style={styles.modalCategoryEmoji}>{emoji}</Text>
                      <Text
                        style={[
                          styles.modalCategoryText,
                          isActive && styles.modalCategoryTextActive,
                        ]}
                      >
                        {displayLabel}
                      </Text>
                    </View>
                    {isActive && (
                      <Ionicons name="checkmark" size={18} color="#721827" />
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* 4. Filter status banner */}
      <View style={styles.summaryRow}>
        <Text style={styles.summaryTitle}>
          Đang xem: <Text style={styles.summaryHighlight}>{categoryLabel}</Text>
        </Text>
        <Text style={styles.summaryCount}>Tìm thấy {visibleProductCount} món</Text>
      </View>

      {/* 5. Product Grid List */}
      <FlatList
        style={styles.productList}
        data={filteredProducts}
        keyExtractor={(item) => item.id.toString()}
        numColumns={2}
        columnWrapperStyle={styles.columnWrapper}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => {
          const quantity = cart[item.id] || 0;
          return (
            <View style={styles.card}>
              <View style={styles.imageWrap}>
                <Image
                  source={{
                    uri: item.imageUrl || getProductImageUrl(item.name),
                  }}
                  style={styles.productImage}
                  resizeMode="cover"
                />
              </View>

              <View style={styles.info}>
                <Text style={styles.name} numberOfLines={2}>
                  {item.name}
                </Text>

                <Text style={styles.price}>
                  {item.price?.toLocaleString()}đ
                </Text>

                {/* Counter Stepper Redesign */}
                <View style={styles.stepperContainer}>
                  {quantity === 0 ? (
                    <TouchableOpacity
                      style={styles.addCartBtn}
                      onPress={() => updateQuantity(item.id, 1)}
                    >
                      <Ionicons name="add" size={14} color="#FFF" />
                      <Text style={styles.addCartBtnText}>Thêm</Text>
                    </TouchableOpacity>
                  ) : (
                    <View style={styles.qtyCapsule}>
                      <TouchableOpacity
                        style={styles.qtyCapsuleBtn}
                        onPress={() => updateQuantity(item.id, -1)}
                      >
                        <Ionicons name="remove" size={14} color="#721827" />
                      </TouchableOpacity>
                      <Text style={styles.qtyCapsuleText}>{quantity}</Text>
                      <TouchableOpacity
                        style={styles.qtyCapsuleBtn}
                        onPress={() => updateQuantity(item.id, 1)}
                      >
                        <Ionicons name="add" size={14} color="#721827" />
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.centeredEmpty}>
            <Ionicons name="sad-outline" size={44} color="#A0A0A0" />
            <Text style={styles.emptyText}>Không tìm thấy món phù hợp.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  bgGlowTop: {
    position: "absolute",
    top: -120,
    right: -60,
    width: 240,
    height: 240,
    borderRadius: 999,
    backgroundColor: "rgba(224, 122, 95, 0.08)",
  },
  bgGlowBottom: {
    position: "absolute",
    bottom: 120,
    left: -120,
    width: 280,
    height: 280,
    borderRadius: 999,
    backgroundColor: "rgba(212, 163, 115, 0.08)",
  },
  headerContainer: {
    backgroundColor: "#721827",
    padding: 20,
    paddingTop: 56,
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    shadowColor: "#721827",
    shadowOpacity: 0.15,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTextBlock: { flex: 1, paddingRight: 12 },
  welcomeText: { color: "rgba(255, 255, 255, 0.72)", fontSize: 13, fontWeight: "500" },
  userNameText: { color: "#FFF", fontSize: 20, fontWeight: "900", marginTop: 2 },
  profileBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.25)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLetter: { color: "#721827", fontWeight: "900", fontSize: 16 },
  loyaltyCard: {
    marginTop: 18,
    backgroundColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 20,
    padding: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.12)",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  loyaltyInfo: { flex: 1 },
  loyaltyBadgeRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  loyaltyBadgeText: { color: "#FFF", fontWeight: "800", fontSize: 13.5 },
  loyaltyPoints: { color: "#D98A96", fontSize: 12, fontWeight: "700", marginTop: 4 },
  loyaltyPromo: {
    backgroundColor: "#D4526A",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: "center",
  },
  loyaltyPromoText: { color: "#FFF", fontWeight: "900", fontSize: 12, letterSpacing: 0.5 },
  loyaltyPromoSub: { color: "rgba(255, 255, 255, 0.8)", fontSize: 9, fontWeight: "600", marginTop: 1 },
  
  userModalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(28, 17, 8, 0.45)",
    justifyContent: "flex-start",
    paddingTop: 110,
    paddingHorizontal: 20,
  },
  dropdownMenu: {
    width: 250,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#E8DFE0",
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
    padding: 12,
    alignSelf: "flex-end",
  },
  dropdownHeader: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#F4EDE4",
    marginBottom: 6,
  },
  dropdownTitle: { fontSize: 14.5, fontWeight: "900", color: "#721827" },
  dropdownSubtitle: { marginTop: 2, fontSize: 11.5, color: "#8A8A8A", lineHeight: 16 },
  dropdownItem: {
    minHeight: 52,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: "#FCF9FA",
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  dropdownPrimaryItem: { backgroundColor: "#721827" },
  dropdownDangerItem: { backgroundColor: "#FDF2EF", borderWidth: 1, borderColor: "#FADAD3" },
  dropdownItemIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  dropdownItemIconLight: { backgroundColor: "#F5E6E8" },
  dropdownItemBody: { flex: 1 },
  dropdownText: { fontSize: 13.5, color: "#721827", fontWeight: "800" },
  dropdownPrimaryText: { fontSize: 13.5, color: "#FFF", fontWeight: "900" },
  dropdownMeta: { marginTop: 1, fontSize: 11, color: "#8A8A8A" },
  dropdownMetaLight: { marginTop: 1, fontSize: 11, color: "#D4526A", fontWeight: "600" },
  
  searchContainer: { paddingHorizontal: 16, paddingTop: 16 },
  searchRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  searchInner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFF",
    borderRadius: 20,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
    shadowColor: "#721827",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 14, color: "#2E2E2E", fontWeight: "500" },
  clearBtn: { padding: 4 },
  
  filterBtn: {
    width: 48,
    height: 48,
    borderRadius: 20,
    backgroundColor: "#FFF",
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#721827",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  filterBtnActive: {
    backgroundColor: "#721827",
    borderColor: "#721827",
  },

  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(28, 17, 8, 0.45)",
    justifyContent: "flex-end",
  },
  bottomSheet: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: Platform.OS === "ios" ? 40 : 24,
    maxHeight: "80%",
  },
  bottomSheetHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F4EDE4",
    paddingBottom: 14,
    marginBottom: 10,
  },
  bottomSheetTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#721827",
  },
  bottomSheetContent: {
    paddingVertical: 6,
  },
  modalCategoryItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 14,
    marginBottom: 8,
    backgroundColor: "#FCF9FA",
  },
  modalCategoryItemActive: {
    backgroundColor: "#FAF0F1",
    borderWidth: 1,
    borderColor: "#EAD6D8",
  },
  modalCategoryLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  modalCategoryEmoji: {
    fontSize: 18,
  },
  modalCategoryText: {
    fontSize: 14.5,
    color: "#2E2E2E",
    fontWeight: "700",
  },
  modalCategoryTextActive: {
    color: "#721827",
    fontWeight: "900",
  },
  
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  summaryTitle: { fontSize: 12.5, color: "#7A7A7A", fontWeight: "600" },
  summaryHighlight: { color: "#721827", fontWeight: "800" },
  summaryCount: { fontSize: 12, color: "#D4526A", fontWeight: "700" },
  
  productList: { flex: 1 },
  listContent: { paddingHorizontal: 14, paddingBottom: 24 },
  columnWrapper: { justifyContent: "space-between" },
  card: {
    backgroundColor: "#FFF",
    borderRadius: 24,
    padding: 10,
    marginBottom: 14,
    width: "48%",
    borderWidth: 1,
    borderColor: "#EBE3E4",
    shadowColor: "#721827",
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  imageWrap: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#FCF9FA",
    position: "relative",
  },
  productImage: { width: "100%", aspectRatio: 1.1, backgroundColor: "#EFEBE4" },
  
  info: { width: "100%", paddingTop: 8, flexGrow: 1 },
  name: { fontSize: 14, fontWeight: "800", color: "#2E2E2E", lineHeight: 18 },
  price: { color: "#1D7A46", fontWeight: "900", fontSize: 14, marginTop: 4 },
  stepperContainer: { marginTop: 10, width: "100%", minHeight: 36, justifyContent: "center" },
  
  addCartBtn: {
    backgroundColor: "#721827",
    borderRadius: 18,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    shadowColor: "#721827",
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  addCartBtnText: { color: "#FFF", fontSize: 12, fontWeight: "900" },
  
  qtyCapsule: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#FAF0F1",
    borderRadius: 18,
    paddingHorizontal: 4,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: "#EAD6D8",
  },
  qtyCapsuleBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#FFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  qtyCapsuleText: { minWidth: 20, textAlign: "center", fontWeight: "900", color: "#721827", fontSize: 13 },
  
  centeredEmpty: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 80, gap: 10 },
  centered: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#FFFFFF" },
  emptyText: { color: "#8A8A8A", fontWeight: "700", fontSize: 14 },
});

