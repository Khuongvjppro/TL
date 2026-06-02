import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  Linking,
  ScrollView,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { useSelector, useDispatch } from "react-redux";
import {
  appendOrderItem,
  changeOrderStatus,
  fetchOrders,
  modifyOrderItem,
} from "../../store/orderSlice";
import { fetchTables } from "../../store/tableSlice";
import {
  createOrderPayment,
  createVnpayOrderPayment,
  fetchPaymentByOrder,
} from "../../store/paymentSlice";
import { getRoleKey } from "../../utils/userDisplay";
import { fetchProducts } from "../../store/productSlice";
import { Ionicons } from "@expo/vector-icons";

const STATUS_THEME = {
  PENDING: { bg: "#FFF9F0", text: "#E65100", border: "#FFE0B2", stripe: "#FF9800", icon: "hourglass-outline", label: "Chờ xử lý" },
  PROCESSING: { bg: "#EBF3FC", text: "#0D47A1", border: "#BBDEFB", stripe: "#2196F3", icon: "cafe-outline", label: "Đang pha" },
  COMPLETED: { bg: "#EAF7EE", text: "#1B5E20", border: "#C8E6C9", stripe: "#4CAF50", icon: "checkmark-circle-outline", label: "Hoàn thành" },
  CANCELLED: { bg: "#FFF0F2", text: "#B71C1C", border: "#FFCDD2", stripe: "#F44336", icon: "close-circle-outline", label: "Đã hủy" },
};

const PAYMENT_METHOD_LABEL = {
  CASH: "Tiền mặt",
  TRANSFER: "Chuyển khoản",
  MOMO: "Ví MoMo",
  VNPAY: "VNPay",
};

export default function OrderDetailScreen({ route, navigation }) {
  const { orderId } = route.params;
  const dispatch = useDispatch();
  const [methodModalVisible, setMethodModalVisible] = useState(false);
  const [itemModalVisible, setItemModalVisible] = useState(false);

  const order = useSelector((state) =>
    state.orders.list.find((o) => o.id === orderId),
  );
  const userRole = useSelector((state) => state.auth.user?.role);
  const role = getRoleKey(userRole);
  const payment = useSelector((state) => state.payments.byOrderId[orderId]);
  const products = useSelector((state) =>
    state.products.list.filter((p) => p.isAvailable),
  );

  const canCheckout =
    role === "ADMIN" || role === "MANAGER" || role === "STAFF";
  const isPaid = payment?.status === "SUCCESS";
  const canEditItems =
    canCheckout &&
    (order?.status === "PENDING" || order?.status === "PROCESSING");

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
    if (orderId) {
      dispatch(fetchPaymentByOrder(orderId));
      dispatch(fetchProducts());
    }
  }, [dispatch, orderId]);

  if (!order) {
    return (
      <View style={styles.centered}>
        <Ionicons name="alert-circle-outline" size={48} color="#D4526A" />
        <Text style={styles.errorText}>Không tìm thấy đơn hàng</Text>
      </View>
    );
  }

  const statusTheme = STATUS_THEME[order.status] || STATUS_THEME.PENDING;

  const handleStatusChange = (newStatus) => {
    if (newStatus === "COMPLETED" && !isPaid) {
      Alert.alert("Thông báo", "Đơn hàng chưa được thanh toán");
      return;
    }
    Alert.alert("Xác nhận", `Chuyển sang trạng thái "${STATUS_THEME[newStatus]?.label || newStatus}"?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xác nhận",
        onPress: async () => {
          try {
            await dispatch(
              changeOrderStatus({ id: order.id, value: newStatus }),
            ).unwrap();
            dispatch(fetchTables());
          } catch (e) {
            Alert.alert(
              "Lỗi",
              e.message || "Không thể cập nhật trạng thái đơn",
            );
          }
        },
      },
    ]);
  };

  const handlePayment = (method) => {
    Alert.alert("Xác nhận", `Thanh toán đơn bằng ${PAYMENT_METHOD_LABEL[method] || method}?`, [
      { text: "Hủy", style: "cancel" },
      {
        text: "Xác nhận",
        onPress: async () => {
          try {
            if (method === "VNPAY") {
              const res = await dispatch(
                createVnpayOrderPayment(order.id),
              ).unwrap();
              setMethodModalVisible(false);
              if (res?.paymentUrl) {
                navigation.navigate("VnpayWebView", {
                  paymentUrl: res.paymentUrl,
                  orderId: order.id,
                });
              } else {
                Alert.alert("Lỗi", "Không tạo được URL thanh toán VNPay");
              }
              return;
            }

            await dispatch(
              createOrderPayment({
                orderId: order.id,
                method,
                amount: order.totalAmount,
              }),
            ).unwrap();

            if (method === "CASH" && order.status !== "COMPLETED") {
              await dispatch(
                changeOrderStatus({ id: order.id, value: "COMPLETED" }),
              ).unwrap();
            }

            await dispatch(fetchOrders());
            dispatch(fetchTables());
            setMethodModalVisible(false);
            Alert.alert("Thành công", "Thanh toán thành công");
          } catch (e) {
            Alert.alert("Lỗi", e.message || "Không thể thanh toán đơn");
          }
        },
      },
    ]);
  };

  const handleChangeItemQty = async (item, delta) => {
    if (!canEditItems) return;
    const nextQty = item.quantity + delta;
    if (nextQty < 1) return;

    try {
      await dispatch(
        modifyOrderItem({
          orderId: order.id,
          itemId: item.id,
          data: { quantity: nextQty, note: item.note || null },
        }),
      ).unwrap();
    } catch (e) {
      Alert.alert("Lỗi", e.message || "Không thể cập nhật số lượng món");
    }
  };

  const handleAddItem = async (product) => {
    try {
      await dispatch(
        appendOrderItem({
          orderId: order.id,
          data: { productId: product.id, quantity: 1, note: null },
        }),
      ).unwrap();
      setItemModalVisible(false);
    } catch (e) {
      Alert.alert("Lỗi", e.message || "Không thể thêm món vào đơn");
    }
  };

  return (
    <View style={styles.mainContainer}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Top Premium Card: Order Identifier */}
        <View style={styles.topCard}>
          <View style={styles.topCardHeader}>
            <View>
              <Text style={styles.orderIdTitle}>Mã đơn hàng</Text>
              <Text style={styles.orderIdValue}>#{order.id}</Text>
            </View>
            <View style={[styles.statusBadge, { backgroundColor: statusTheme.bg, borderColor: statusTheme.border }]}>
              <Ionicons name={statusTheme.icon} size={13} color={statusTheme.text} style={styles.statusIcon} />
              <Text style={[styles.statusBadgeText, { color: statusTheme.text }]}>
                {statusTheme.label}
              </Text>
            </View>
          </View>

          <View style={styles.topCardDivider} />

          <View style={styles.infoRowGrid}>
            <View style={styles.infoCol}>
              <Ionicons name="grid-outline" size={15} color="#8A8A8A" />
              <Text style={styles.infoColVal} numberOfLines={1}>
                {order.tableName || "Mang đi / Online"}
              </Text>
            </View>
            <View style={styles.infoCol}>
              <Ionicons name="person-outline" size={15} color="#8A8A8A" />
              <Text style={styles.infoColVal} numberOfLines={1}>
                {order.createdBy || "Khách hàng"}
              </Text>
            </View>
            <View style={styles.infoCol}>
              <Ionicons name="time-outline" size={15} color="#8A8A8A" />
              <Text style={styles.infoColVal}>
                {new Date(order.createdAt).toLocaleTimeString("vi-VN", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </Text>
            </View>
          </View>
        </View>

        {/* Customer & Shipping Details (if present) */}
        {(order.customerName || order.customerPhone || order.deliveryAddress) && (
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="receipt-outline" size={18} color="#721827" />
              <Text style={styles.sectionHeaderTitle}>Thông tin giao hàng</Text>
            </View>

            {!!order.customerName && (
              <View style={styles.shippingDetailRow}>
                <Ionicons name="person-circle-outline" size={16} color="#8A8A8A" style={styles.shippingIcon} />
                <Text style={styles.shippingDetailVal}>
                  Người nhận: <Text style={styles.textBold}>{order.customerName}</Text>
                </Text>
              </View>
            )}
            {!!order.customerPhone && (
              <View style={styles.shippingDetailRow}>
                <Ionicons name="call-outline" size={16} color="#8A8A8A" style={styles.shippingIcon} />
                <Text style={styles.shippingDetailVal}>
                  SĐT: <Text style={styles.textBold}>{order.customerPhone}</Text>
                </Text>
              </View>
            )}
            {!!order.deliveryAddress && (
              <View style={styles.shippingDetailRow}>
                <Ionicons name="pin-outline" size={16} color="#8A8A8A" style={styles.shippingIcon} />
                <Text style={styles.shippingDetailVal} numberOfLines={3}>
                  Địa chỉ: <Text style={styles.textBold}>{order.deliveryAddress}</Text>
                </Text>
              </View>
            )}

            <View style={styles.cardDivider} />

            <View style={styles.pricingRow}>
              <Text style={styles.pricingLabel}>Tạm tính:</Text>
              <Text style={styles.pricingValue}>
                {Number(order.subtotalAmount || 0).toLocaleString()}đ
              </Text>
            </View>
            <View style={styles.pricingRow}>
              <Text style={styles.pricingLabel}>Phí vận chuyển:</Text>
              <Text style={styles.pricingValue}>
                {Number(order.deliveryFee || 0).toLocaleString()}đ
              </Text>
            </View>
          </View>
        )}

        {/* Items List Card */}
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="cafe-outline" size={18} color="#721827" />
            <Text style={styles.sectionHeaderTitle}>Danh sách món nước</Text>
          </View>

          {order.items && order.items.length > 0 ? (
            order.items.map((item, index) => {
              const isCancelled = item.status === "CANCELLED";
              return (
                <View key={item.id ? item.id.toString() : index.toString()} style={[styles.itemRow, isCancelled && styles.itemRowCancelled]}>
                  {/* Left Column: Cafe avatar and details */}
                  <View style={styles.itemAvatarContainer}>
                    <View style={[styles.itemAvatarCircle, { backgroundColor: isCancelled ? "#F5EBEF" : "#FAF0F1" }]}>
                      <Ionicons name="cafe-outline" size={18} color={isCancelled ? "#B71C1C" : "#8C1D31"} />
                    </View>
                    <View style={styles.itemDetailsCol}>
                      <Text style={[styles.itemName, isCancelled && styles.itemNameCancelled]} numberOfLines={2}>
                        {item.productName}
                      </Text>
                      <Text style={[styles.itemPrice, isCancelled && styles.itemPriceCancelled]}>
                        {Number(item.subtotal || 0).toLocaleString()}đ
                      </Text>

                      {isCancelled && (
                        <View style={styles.cancelReasonBadge}>
                          <Ionicons name="warning-outline" size={10} color="#B71C1C" />
                          <Text style={styles.cancelReasonText} numberOfLines={1}>
                            Đã hủy {item.cancelReason ? `• ${item.cancelReason}` : ""}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>

                  {/* Right Column: Quantities controls */}
                  <View style={styles.qtyControlContainer}>
                    {!isCancelled && canEditItems ? (
                      <View style={styles.qtyControlWrapper}>
                        <TouchableOpacity
                          activeOpacity={0.7}
                          style={styles.qtyButton}
                          onPress={() => handleChangeItemQty(item, -1)}
                        >
                          <Ionicons name="remove" size={14} color="#8C1D31" />
                        </TouchableOpacity>
                        <Text style={styles.qtyValText}>{item.quantity}</Text>
                        <TouchableOpacity
                          activeOpacity={0.7}
                          style={styles.qtyButton}
                          onPress={() => handleChangeItemQty(item, 1)}
                        >
                          <Ionicons name="add" size={14} color="#8C1D31" />
                        </TouchableOpacity>
                      </View>
                    ) : (
                      <View style={styles.staticQtyBadge}>
                        <Text style={[styles.staticQtyText, isCancelled && styles.staticQtyTextCancelled]}>
                          x{item.quantity}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })
          ) : (
            <Text style={styles.emptyText}>Đơn hàng chưa có món nào.</Text>
          )}

          {canEditItems && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.addItemOutlineBtn}
              onPress={() => setItemModalVisible(true)}
            >
              <Ionicons name="add-circle-outline" size={16} color="#8C1D31" />
              <Text style={styles.addItemOutlineText}>Thêm món nước</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Payment Summary Box */}
        {payment ? (
          <View style={[styles.paymentBox, payment.status === "SUCCESS" ? styles.paymentBoxPaid : styles.paymentBoxPending]}>
            <View style={styles.paymentBoxHeader}>
              <Ionicons
                name={payment.status === "SUCCESS" ? "checkmark-circle" : "alert-circle"}
                size={20}
                color={payment.status === "SUCCESS" ? "#1B5E20" : "#E65100"}
              />
              <Text style={[styles.paymentBoxTitle, { color: payment.status === "SUCCESS" ? "#1B5E20" : "#E65100" }]}>
                {payment.status === "SUCCESS" ? "Đã thanh toán thành công" : "Thanh toán chưa hoàn tất"}
              </Text>
            </View>
            <View style={styles.paymentBoxBody}>
              <View style={styles.paymentDetailRow}>
                <Text style={styles.paymentDetailLabel}>Phương thức:</Text>
                <Text style={styles.paymentDetailVal}>{PAYMENT_METHOD_LABEL[payment.method] || payment.method}</Text>
              </View>
              <View style={styles.paymentDetailRow}>
                <Text style={styles.paymentDetailLabel}>Số tiền:</Text>
                <Text style={[styles.paymentDetailVal, styles.textBold]}>
                  {Number(payment.amount || 0).toLocaleString()}đ
                </Text>
              </View>
            </View>
          </View>
        ) : (
          order.status !== "CANCELLED" && (
            <View style={[styles.paymentBox, styles.paymentBoxPending]}>
              <View style={styles.paymentBoxHeader}>
                <Ionicons name="alert-circle-outline" size={20} color="#E65100" />
                <Text style={[styles.paymentBoxTitle, { color: "#E65100" }]}>Chưa thanh toán</Text>
              </View>
              <Text style={styles.paymentBoxSubtitle}>Hãy chọn nút "Thanh toán" phía dưới để hoàn tất đơn hàng.</Text>
            </View>
          )
        )}

        {/* Total Cost Display */}
        <View style={styles.totalCostCard}>
          <Text style={styles.totalCostLabel}>Tổng cộng hóa đơn</Text>
          <Text style={styles.totalCostValue}>
            {Number(order.totalAmount || 0).toLocaleString()}đ
          </Text>
        </View>

        <View style={styles.bottomSpacing} />
      </ScrollView>

      {/* Floating Sticky Bottom Actions Bar */}
      <View style={styles.bottomActionBar}>
        <View style={styles.actionBarRow}>
          {order.status === "PENDING" && (
            <TouchableOpacity
              activeOpacity={0.9}
              style={[styles.actionBtn, styles.actionBtnBlue]}
              onPress={() => handleStatusChange("PROCESSING")}
            >
              <Ionicons name="cafe-outline" size={18} color="#fff" />
              <Text style={styles.actionBtnText}>Bắt đầu pha</Text>
            </TouchableOpacity>
          )}

          {order.status === "PROCESSING" && (
            <TouchableOpacity
              activeOpacity={0.9}
              style={[styles.actionBtn, styles.actionBtnGreen, !isPaid && styles.actionBtnDisabled]}
              onPress={() => handleStatusChange("COMPLETED")}
              disabled={!isPaid}
            >
              <Ionicons name="checkmark-circle-outline" size={18} color="#fff" />
              <Text style={styles.actionBtnText}>Hoàn thành</Text>
            </TouchableOpacity>
          )}

          {(order.status === "PENDING" || order.status === "PROCESSING") && (
            <TouchableOpacity
              activeOpacity={0.9}
              style={[styles.actionBtn, styles.actionBtnRedOutline]}
              onPress={() => handleStatusChange("CANCELLED")}
            >
              <Ionicons name="close-circle-outline" size={18} color="#B71C1C" />
              <Text style={styles.actionBtnRedOutlineText}>Hủy đơn</Text>
            </TouchableOpacity>
          )}
        </View>

        {canCheckout && order.status !== "CANCELLED" && !isPaid && (
          <TouchableOpacity
            activeOpacity={0.9}
            style={styles.actionBtnCheckout}
            onPress={() => setMethodModalVisible(true)}
          >
            <Ionicons name="card-outline" size={20} color="#fff" />
            <Text style={styles.actionBtnCheckoutText}>Thanh toán ngay</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Modal Selection for Payment Methods */}
      <Modal
        visible={methodModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMethodModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalCardTitle}>Phương thức thanh toán</Text>
              <TouchableOpacity onPress={() => setMethodModalVisible(false)}>
                <Ionicons name="close" size={20} color="#8A8A8A" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalCardSubtitle}>Vui lòng chọn cổng thanh toán phù hợp:</Text>

            {[
              { key: "CASH", label: "Tiền mặt (Cash)", icon: "cash-outline", color: "#1B5E20" },
              { key: "TRANSFER", label: "Chuyển khoản (Bank)", icon: "business-outline", color: "#0D47A1" },
              { key: "MOMO", label: "Ví MoMo", icon: "wallet-outline", color: "#C2185B" },
              { key: "VNPAY", label: "VNPay (QR Code)", icon: "qr-code-outline", color: "#D32F2F" },
            ].map((m) => (
              <TouchableOpacity
                key={m.key}
                activeOpacity={0.7}
                style={styles.paymentMethodRowItem}
                onPress={() => handlePayment(m.key)}
              >
                <View style={[styles.methodIconBg, { backgroundColor: m.color + "15" }]}>
                  <Ionicons name={m.icon} size={18} color={m.color} />
                </View>
                <Text style={styles.paymentMethodText}>{m.label}</Text>
                <Ionicons name="chevron-forward" size={16} color="#C0C0C0" />
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Modal Selection for Adding Items */}
      <Modal
        visible={itemModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setItemModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalCardTitle}>Thêm món nước</Text>
              <TouchableOpacity onPress={() => setItemModalVisible(false)}>
                <Ionicons name="close" size={20} color="#8A8A8A" />
              </TouchableOpacity>
            </View>
            <Text style={styles.modalCardSubtitle}>Chọn món uống khả dụng bên dưới:</Text>

            <ScrollView style={{ maxHeight: 320 }} showsVerticalScrollIndicator={false}>
              {products && products.length > 0 ? (
                products.map((p) => (
                  <TouchableOpacity
                    key={p.id.toString()}
                    activeOpacity={0.7}
                    style={styles.addProductRowItem}
                    onPress={() => handleAddItem(p)}
                  >
                    <View style={styles.addProductAvatarBg}>
                      <Ionicons name="cafe-outline" size={16} color="#8C1D31" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.addProductName}>{p.name}</Text>
                      <Text style={styles.addProductPrice}>{Number(p.price || 0).toLocaleString()}đ</Text>
                    </View>
                    <View style={styles.addProductPlusBtn}>
                      <Ionicons name="add" size={16} color="#fff" />
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <Text style={styles.emptyModalText}>Chưa có món khả dụng nào.</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    backgroundColor: "#FAF8F9",
  },
  centered: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FAF8F9",
    padding: 20,
    gap: 12,
  },
  errorText: {
    color: "#721827",
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },
  scrollContent: {
    padding: 16,
  },
  bottomSpacing: {
    height: 140, // Spacer for sticky footer
  },

  // Top Identifier Card
  topCard: {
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
  topCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  orderIdTitle: {
    color: "#8A8A8A",
    fontSize: 12,
    fontWeight: "700",
  },
  orderIdValue: {
    color: "#2E2E2E",
    fontSize: 20,
    fontWeight: "900",
    marginTop: 2,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  statusIcon: {
    marginRight: 4,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: "800",
  },
  topCardDivider: {
    height: 1,
    backgroundColor: "#F2E6E8",
    marginVertical: 12,
  },
  infoRowGrid: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  infoCol: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  infoColVal: {
    fontSize: 12.5,
    fontWeight: "700",
    color: "#555555",
    flex: 1,
  },

  // Sections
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
    gap: 8,
    marginBottom: 14,
  },
  sectionHeaderTitle: {
    fontSize: 14.5,
    fontWeight: "900",
    color: "#721827",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  cardDivider: {
    height: 1,
    backgroundColor: "#F2E6E8",
    marginVertical: 12,
  },

  // Shipping
  shippingDetailRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  shippingIcon: {
    marginTop: 2,
    marginRight: 8,
  },
  shippingDetailVal: {
    flex: 1,
    color: "#555",
    fontSize: 13,
    lineHeight: 18,
  },
  textBold: {
    fontWeight: "700",
    color: "#2E2E2E",
  },

  // Item List
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#FAF0F2",
  },
  itemRowCancelled: {
    opacity: 0.65,
  },
  itemAvatarContainer: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 10,
  },
  itemAvatarCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  itemDetailsCol: {
    flex: 1,
  },
  itemName: {
    fontSize: 13.5,
    fontWeight: "800",
    color: "#2E2E2E",
    lineHeight: 18,
  },
  itemNameCancelled: {
    textDecorationLine: "line-through",
    color: "#888",
  },
  itemPrice: {
    fontSize: 13,
    fontWeight: "700",
    color: "#8C1D31",
    marginTop: 3,
  },
  itemPriceCancelled: {
    color: "#888",
  },
  cancelReasonBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFF0F2",
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginTop: 4,
    alignSelf: "flex-start",
  },
  cancelReasonText: {
    color: "#B71C1C",
    fontSize: 10,
    fontWeight: "700",
  },

  // Qty Controls
  qtyControlContainer: {
    alignItems: "flex-end",
  },
  qtyControlWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FAF0F1",
    borderRadius: 15,
    padding: 3,
  },
  qtyButton: {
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
  qtyValText: {
    fontSize: 13.5,
    fontWeight: "900",
    color: "#721827",
    paddingHorizontal: 10,
    textAlign: "center",
  },
  staticQtyBadge: {
    backgroundColor: "#FAF8F9",
    borderWidth: 1,
    borderColor: "#EBE3E4",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  staticQtyText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: "#555",
  },
  staticQtyTextCancelled: {
    color: "#888",
  },

  // Add Item Buttons
  addItemOutlineBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1.5,
    borderColor: "#8C1D31",
    borderStyle: "dashed",
    borderRadius: 14,
    paddingVertical: 11,
    marginTop: 14,
  },
  addItemOutlineText: {
    color: "#8C1D31",
    fontSize: 13.5,
    fontWeight: "800",
  },

  // Pricing Rows
  pricingRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  pricingLabel: {
    color: "#8A8A8A",
    fontSize: 13,
    fontWeight: "600",
  },
  pricingValue: {
    color: "#2E2E2E",
    fontSize: 13,
    fontWeight: "700",
  },

  // Payment Box
  paymentBox: {
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    marginBottom: 12,
  },
  paymentBoxPaid: {
    backgroundColor: "#EAF7EE",
    borderColor: "#C8E6C9",
  },
  paymentBoxPending: {
    backgroundColor: "#FFF9F0",
    borderColor: "#FFE0B2",
  },
  paymentBoxHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  paymentBoxTitle: {
    fontSize: 14,
    fontWeight: "900",
  },
  paymentBoxSubtitle: {
    fontSize: 12.5,
    color: "#666",
    lineHeight: 17,
  },
  paymentBoxBody: {
    gap: 4,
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

  // Bottom Sticky Actions Bar
  bottomActionBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#FFFFFF",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#EBE3E4",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -3 },
    elevation: 8,
    gap: 10,
  },
  actionBarRow: {
    flexDirection: "row",
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 14,
    paddingVertical: 14,
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  actionBtnBlue: {
    backgroundColor: "#2196F3",
    shadowColor: "#2196F3",
  },
  actionBtnGreen: {
    backgroundColor: "#4CAF50",
    shadowColor: "#4CAF50",
  },
  actionBtnRedOutline: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1.5,
    borderColor: "#FFCDD2",
    shadowColor: "#000",
    shadowOpacity: 0.02,
  },
  actionBtnDisabled: {
    backgroundColor: "#BDBDBD",
    shadowColor: "#000",
    opacity: 0.5,
  },
  actionBtnText: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 14,
  },
  actionBtnRedOutlineText: {
    color: "#B71C1C",
    fontWeight: "900",
    fontSize: 14,
  },
  actionBtnCheckout: {
    width: "100%",
    backgroundColor: "#8C1D31",
    borderRadius: 14,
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
  },
  actionBtnCheckoutText: {
    color: "#FFFFFF",
    fontWeight: "900",
    fontSize: 14.5,
  },

  // Modals Styling
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    width: "100%",
    maxWidth: 380,
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    padding: 20,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 15,
    shadowOffset: { width: 0, height: 5 },
    elevation: 10,
  },
  modalHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  modalCardTitle: {
    fontSize: 16.5,
    fontWeight: "900",
    color: "#721827",
  },
  modalCardSubtitle: {
    fontSize: 12.5,
    color: "#8A8A8A",
    fontWeight: "600",
    marginBottom: 16,
  },
  paymentMethodRowItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FAF8F9",
    borderWidth: 1,
    borderColor: "#EBE3E4",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  methodIconBg: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  paymentMethodText: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "800",
    color: "#2E2E2E",
  },
  emptyModalText: {
    textAlign: "center",
    color: "#8A8A8A",
    marginVertical: 20,
    fontSize: 13,
    fontWeight: "600",
  },

  // Add Product Modal Items
  addProductRowItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FAF8F9",
    borderWidth: 1,
    borderColor: "#EBE3E4",
    borderRadius: 14,
    padding: 10,
    marginBottom: 8,
  },
  addProductAvatarBg: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#FAF0F1",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 10,
  },
  addProductName: {
    fontSize: 13,
    fontWeight: "800",
    color: "#2E2E2E",
  },
  addProductPrice: {
    fontSize: 12,
    fontWeight: "700",
    color: "#8C1D31",
    marginTop: 2,
  },
  addProductPlusBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#8C1D31",
    alignItems: "center",
    justifyContent: "center",
  },
});
