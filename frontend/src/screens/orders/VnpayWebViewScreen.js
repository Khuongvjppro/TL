import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  TouchableOpacity,
  SafeAreaView,
  Alert,
} from "react-native";
import { WebView } from "react-native-webview";
import { Ionicons } from "@expo/vector-icons";
import { useDispatch } from "react-redux";
import { fetchOrders } from "../../store/orderSlice";
import { fetchPaymentByOrder } from "../../store/paymentSlice";
import { fetchTables } from "../../store/tableSlice";

export default function VnpayWebViewScreen({ route, navigation }) {
  const { paymentUrl, orderId } = route.params;
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);

  const handleNavigationStateChange = async (navState) => {
    const { url } = navState;

    // Phát hiện URL chuyển hướng về trang return của VNPay
    if (url.includes("/payments/vnpay/return") || url.includes("vnp_ResponseCode=")) {
      let responseCode = "99";
      const codeMatch = url.match(/[?&]vnp_ResponseCode=([^&]+)/);
      if (codeMatch) {
        responseCode = codeMatch[1];
      }

      // Đóng WebView và thông báo kết quả
      if (responseCode === "00") {
        Alert.alert("Thành công", "Thanh toán qua cổng VNPay thành công!");
      } else {
        Alert.alert("Thất bại", "Thanh toán VNPay không thành công hoặc bị hủy.");
      }

      // Tải lại dữ liệu mới nhất
      try {
        await dispatch(fetchOrders()).unwrap();
        await dispatch(fetchPaymentByOrder(orderId)).unwrap();
        dispatch(fetchTables());
      } catch (err) {
        console.log("Error refreshing after payment:", err);
      }

      // Quay lại màn hình trước đó
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      {/* Header Bar */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            Alert.alert(
              "Xác nhận",
              "Bạn muốn hủy giao dịch thanh toán này?",
              [
                { text: "Không", style: "cancel" },
                { text: "Đúng, hủy", onPress: () => navigation.goBack() },
              ]
            );
          }}
        >
          <Ionicons name="close" size={24} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Thanh toán VNPay</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* WebView */}
      <View style={styles.webviewContainer}>
        <WebView
          source={{ uri: paymentUrl }}
          onNavigationStateChange={handleNavigationStateChange}
          onLoadStart={() => setLoading(true)}
          onLoadEnd={() => setLoading(false)}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          renderLoading={() => (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color="#8C1D31" />
              <Text style={styles.loadingText}>Đang kết nối cổng VNPay...</Text>
            </View>
          )}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#721827",
  },
  header: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#721827",
    paddingHorizontal: 16,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#FFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  webviewContainer: {
    flex: 1,
    backgroundColor: "#FFF",
  },
  loadingContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFF",
    gap: 12,
  },
  loadingText: {
    color: "#555",
    fontSize: 13,
    fontWeight: "500",
  },
});
