import React, { useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Image,
  ActivityIndicator,
  SafeAreaView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch, useSelector } from "react-redux";
import { sendChatMessage } from "../../api/aiApi";
import { setItemQuantity } from "../../store/cartSlice";
import { fetchProducts } from "../../store/productSlice";
import { getProductImageUrl } from "../../utils/productImage";

export default function AIChatScreen() {
  const dispatch = useDispatch();
  const flatListRef = useRef();
  
  // Lấy dữ liệu sản phẩm và giỏ hàng từ Redux store
  const { list: products } = useSelector((state) => state.products);
  const cart = useSelector((state) => state.cart.items);

  const [inputMessage, setInputMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      id: "welcome",
      role: "model",
      text: "Xin chào! Mình là trợ lý ảo The Coffee House. Bạn có cần mình tư vấn chọn đồ uống hay món ăn nào hôm nay không? Hãy nhắn cho mình nhé! ☕✨",
      recommendedProductIds: [],
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);

  // Đảm bảo danh sách sản phẩm đã được load
  useEffect(() => {
    if (products.length === 0) {
      dispatch(fetchProducts());
    }
  }, [dispatch, products]);

  // Cuộn xuống cuối mỗi khi có tin nhắn mới
  const scrollToBottom = () => {
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 100);
  };

  const handleSend = async () => {
    if (!inputMessage.trim()) return;

    const userMessageText = inputMessage.trim();
    setInputMessage("");

    const newUserMsg = {
      id: Date.now().toString(),
      role: "user",
      text: userMessageText,
    };

    setMessages((prev) => [...prev, newUserMsg]);
    scrollToBottom();
    setIsTyping(true);

    try {
      // Chuẩn bị lịch sử trò chuyện gửi lên backend (bỏ tin nhắn chào mừng để tránh thừa context)
      const chatHistory = messages
        .filter((msg) => msg.id !== "welcome")
        .map((msg) => ({
          role: msg.role,
          text: msg.text,
        }));

      // Gọi API gửi tin nhắn sang Backend
      const aiResponse = await sendChatMessage(userMessageText, chatHistory);

      const newAiMsg = {
        id: (Date.now() + 1).toString(),
        role: "model",
        text: aiResponse.reply,
        recommendedProductIds: aiResponse.recommendedProductIds || [],
      };

      setMessages((prev) => [...prev, newAiMsg]);
    } catch (error) {
      const errorMsg = {
        id: (Date.now() + 1).toString(),
        role: "model",
        text: "Xin lỗi bạn, kết nối với AI đang gián đoạn. Bạn thử lại giúp mình nhé!",
        recommendedProductIds: [],
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
      scrollToBottom();
    }
  };

  const updateQuantity = (productId, delta) => {
    const current = cart[productId] || 0;
    const next = Math.max(0, current + delta);
    dispatch(setItemQuantity({ productId, quantity: next }));
  };

  // Render từng thẻ sản phẩm trong Slider gợi ý
  const renderProductCard = (productId) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return null;

    const quantityInCart = cart[productId] || 0;

    return (
      <View key={product.id.toString()} style={styles.productCard}>
        <View style={styles.productCardImageWrap}>
          <Image
            source={{ uri: product.imageUrl || getProductImageUrl(product.name) }}
            style={styles.productImage}
            resizeMode="cover"
          />
        </View>
        <View style={styles.productInfo}>
          <Text style={styles.productName} numberOfLines={1}>
            {product.name}
          </Text>
          <Text style={styles.productPrice}>
            {product.price?.toLocaleString()}đ
          </Text>

          {quantityInCart === 0 ? (
            <TouchableOpacity
              style={styles.addButton}
              onPress={() => updateQuantity(product.id, 1)}
            >
              <Ionicons name="cart-outline" size={13} color="#FFF" />
              <Text style={styles.addButtonText}>Thêm</Text>
            </TouchableOpacity>
          ) : (
            <View style={styles.qtyContainer}>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => updateQuantity(product.id, -1)}
              >
                <Ionicons name="remove" size={12} color="#FFF" />
              </TouchableOpacity>
              <Text style={styles.qtyText}>{quantityInCart}</Text>
              <TouchableOpacity
                style={styles.qtyBtn}
                onPress={() => updateQuantity(product.id, 1)}
              >
                <Ionicons name="add" size={12} color="#FFF" />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderMessageItem = ({ item }) => {
    const isUser = item.role === "user";
    return (
      <View
        style={[
          styles.messageRow,
          isUser ? styles.userRow : styles.modelRow,
        ]}
      >
        {!isUser && (
          <View style={styles.aiAvatar}>
            <Ionicons name="sparkles" size={13} color="#FFF" />
          </View>
        )}
        <View style={{ flexShrink: 1, maxWidth: "80%" }}>
          <View
            style={[
              styles.bubble,
              isUser ? styles.userBubble : styles.modelBubble,
            ]}
          >
            <Text style={[styles.messageText, isUser ? styles.userText : styles.modelText]}>
              {item.text}
            </Text>
          </View>

          {/* Render slider gợi ý sản phẩm nếu có */}
          {!isUser && item.recommendedProductIds && item.recommendedProductIds.length > 0 && (
            <View style={styles.recommendationContainer}>
              <View style={styles.recommendHeader}>
                <Ionicons name="cafe-outline" size={14} color="#D4526A" />
                <Text style={styles.recommendationTitle}>Gợi ý thực đơn cho bạn:</Text>
              </View>
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={item.recommendedProductIds}
                keyExtractor={(id) => id.toString()}
                renderItem={({ item: prodId }) => renderProductCard(prodId)}
                contentContainerStyle={styles.sliderContent}
              />
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTitleWrap}>
          <View style={styles.aiAvatarHeader}>
            <Ionicons name="sparkles" size={14} color="#FFF" />
          </View>
          <View>
            <View style={styles.headerTitleRow}>
              <Text style={styles.headerTitle}>Trợ Lý AI</Text>
              <View style={styles.headerPulseWrap}>
                <View style={styles.pulseInner} />
              </View>
            </View>
            <Text style={styles.headerSubtitle}>Tư vấn thực đơn cá nhân hóa</Text>
          </View>
        </View>
      </View>

      {/* Tin nhắn */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={renderMessageItem}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListFooterComponent={
            isTyping && (
              <View style={[styles.messageRow, styles.modelRow]}>
                <View style={styles.aiAvatar}>
                  <Ionicons name="sparkles" size={13} color="#FFF" />
                </View>
                <View style={[styles.bubble, styles.modelBubble, styles.typingBubble]}>
                  <ActivityIndicator size="small" color="#721827" style={{ marginRight: 8 }} />
                  <Text style={styles.typingText}>Trợ lý đang suy nghĩ...</Text>
                </View>
              </View>
            )
          }
        />

        {/* Input Bar */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Tìm nước uống, đồ ăn hợp gu bạn..."
            placeholderTextColor="#8A8A8A"
            value={inputMessage}
            onChangeText={setInputMessage}
            onSubmitEditing={handleSend}
            returnKeyType="send"
          />
          <TouchableOpacity
            style={[styles.sendBtn, !inputMessage.trim() && styles.sendBtnDisabled]}
            onPress={handleSend}
            disabled={!inputMessage.trim()}
          >
            <Ionicons name="send" size={16} color="#FFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FFFFFF" },
  header: {
    backgroundColor: "#721827",
    paddingHorizontal: 20,
    paddingVertical: 18,
    paddingTop: Platform.OS === "android" ? 44 : 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: "#721827",
    shadowOpacity: 0.1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  headerTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  aiAvatarHeader: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#D4526A",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#D4526A",
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  headerTitleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  headerPulseWrap: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4CD964",
    shadowColor: "#4CD964",
    shadowOpacity: 0.5,
    shadowRadius: 4,
  },
  pulseInner: {
    width: "100%",
    height: "100%",
    borderRadius: 4,
    backgroundColor: "#4CD964",
  },
  headerTitle: { color: "#FFF", fontSize: 18, fontWeight: "900" },
  headerSubtitle: { color: "rgba(255, 255, 255, 0.72)", fontSize: 12, marginTop: 1, fontWeight: "500" },
  
  listContent: { paddingHorizontal: 16, paddingVertical: 20, paddingBottom: 30 },
  messageRow: {
    flexDirection: "row",
    marginBottom: 20,
    alignItems: "flex-end",
  },
  userRow: { justifyContent: "flex-end" },
  modelRow: { justifyContent: "flex-start" },
  aiAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#D4526A",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
    marginBottom: 2,
    shadowColor: "#D4526A",
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  bubble: {
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 12,
    shadowColor: "#721827",
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 1,
  },
  userBubble: {
    backgroundColor: "#721827",
    borderBottomRightRadius: 4,
  },
  modelBubble: {
    backgroundColor: "#FFF",
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: "#EBE3E4",
  },
  typingBubble: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
  },
  messageText: { fontSize: 14, lineHeight: 21, fontWeight: "500" },
  userText: { color: "#FFF" },
  modelText: { color: "#2E2E2E" },
  typingText: { color: "#8A8A8A", fontSize: 13, fontStyle: "italic", fontWeight: "600" },
  
  // Slider gợi ý sản phẩm
  recommendationContainer: {
    marginTop: 12,
    width: "100%",
  },
  recommendHeader: { flexDirection: "row", alignItems: "center", gap: 5, marginBottom: 8, marginLeft: 2 },
  recommendationTitle: {
    fontSize: 12.5,
    fontWeight: "900",
    color: "#D4526A",
  },
  sliderContent: {
    paddingRight: 12,
    gap: 12,
  },
  productCard: {
    width: 154,
    backgroundColor: "#FFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#EBE3E4",
    overflow: "hidden",
    shadowColor: "#721827",
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    marginBottom: 6,
  },
  productCardImageWrap: {
    width: "100%",
    backgroundColor: "#FCF9FA",
  },
  productImage: { width: "100%", height: 86 },
  productInfo: { padding: 10, alignItems: "center" },
  productName: { fontSize: 13, fontWeight: "800", color: "#2E2E2E", marginBottom: 3 },
  productPrice: { fontSize: 13, color: "#1D7A46", fontWeight: "900", marginBottom: 10 },
  addButton: {
    backgroundColor: "#721827",
    paddingVertical: 7,
    borderRadius: 14,
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    shadowColor: "#721827",
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  addButtonText: { color: "#FFF", fontSize: 11, fontWeight: "900" },
  qtyContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#721827",
    borderRadius: 14,
    width: "100%",
    paddingVertical: 3,
    paddingHorizontal: 5,
  },
  qtyBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: { fontSize: 12, fontWeight: "900", color: "#FFF" },

  // Input Bar
  inputBar: {
    flexDirection: "row",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#FFF",
    borderTopWidth: 1,
    borderColor: "#EBE3E4",
    alignItems: "center",
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    paddingHorizontal: 18,
    paddingVertical: Platform.OS === "ios" ? 12 : 8,
    color: "#2E2E2E",
    fontSize: 14.5,
    fontWeight: "500",
    borderWidth: 1.5,
    borderColor: "#E8DFE0",
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#721827",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#721827",
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  sendBtnDisabled: {
    backgroundColor: "#C5B29E",
  },
});

