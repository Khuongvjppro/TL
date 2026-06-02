package com.cafe.service;

import com.cafe.dto.request.OrderRequest;
import com.cafe.dto.request.AddOrderItemRequest;
import com.cafe.dto.request.CancelOrderItemRequest;
import com.cafe.dto.request.UpdateOrderItemRequest;
import com.cafe.dto.response.OrderResponse;
import com.cafe.entity.CafeTable;
import com.cafe.entity.Order;
import com.cafe.entity.OrderItem;
import com.cafe.entity.Payment;
import com.cafe.entity.Product;
import com.cafe.entity.User;
import com.cafe.repository.CafeTableRepository;
import com.cafe.repository.OrderItemRepository;
import com.cafe.repository.OrderRepository;
import com.cafe.repository.PaymentRepository;
import com.cafe.repository.ProductRepository;
import com.cafe.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class OrderService {

        private final OrderRepository orderRepository;
        private final ProductRepository productRepository;
        private final UserRepository userRepository;
        private final CafeTableRepository cafeTableRepository;
        private final OrderItemRepository orderItemRepository;
        private final PaymentRepository paymentRepository;
        private final RealtimeEventService realtimeEventService;
        private final ShippingFeeService shippingFeeService;
        private final PushNotificationService pushNotificationService;

        @Transactional
    public OrderResponse createOrder(OrderRequest request, String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy người dùng"));

                boolean isDeliveryOrder = request.getTableId() == null;

        CafeTable table = null;
        if (request.getTableId() != null) {
            table = cafeTableRepository.findById(request.getTableId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy bàn"));

            if (table.getStatus() == CafeTable.TableStatus.CLEANING) {
                throw new RuntimeException("Bàn đang dọn dẹp, chưa thể tạo đơn");
            }

            if (table.getStatus() == CafeTable.TableStatus.OCCUPIED) {
                throw new RuntimeException("Bàn đang có khách, chưa thể tạo đơn mới");
            }

            if (table.getStatus() == CafeTable.TableStatus.RESERVED) {
                throw new RuntimeException("Bàn đã được đặt trước, chưa thể tạo đơn mới");
            }
                } else {
                        if (request.getDeliveryAddress() == null || request.getDeliveryAddress().isBlank()) {
                                throw new RuntimeException("Vui lòng nhập địa chỉ giao hàng");
                        }

                        if (request.getCustomerName() == null || request.getCustomerName().isBlank()) {
                                throw new RuntimeException("Vui lòng nhập tên người nhận");
                        }

                        if (request.getCustomerPhone() == null || request.getCustomerPhone().isBlank()) {
                                throw new RuntimeException("Vui lòng nhập số điện thoại người nhận");
                        }
        }

                BigDecimal subtotal = BigDecimal.ZERO;

                BigDecimal deliveryFee = BigDecimal.ZERO;

        Order order = Order.builder()
                .user(user)
                .table(table)
                .note(request.getNote())
                                .customerName(request.getCustomerName() != null && !request.getCustomerName().isBlank()
                                                ? request.getCustomerName().trim()
                                                : user.getFullName())
                                .customerPhone(request.getCustomerPhone() != null && !request.getCustomerPhone().isBlank()
                                                ? request.getCustomerPhone().trim()
                                                : user.getPhone())
                                .deliveryAddress(isDeliveryOrder ? request.getDeliveryAddress().trim() : null)
                                .deliveryFee(deliveryFee)
                .status(Order.OrderStatus.PENDING)
                .build();

        List<OrderItem> items = request.getItems().stream().map(itemReq -> {
            Product product = productRepository.findById(itemReq.getProductId())
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy sản phẩm: " + itemReq.getProductId()));

            BigDecimal itemSubtotal = product.getPrice().multiply(BigDecimal.valueOf(itemReq.getQuantity()));

            return OrderItem.builder()
                    .order(order)
                    .product(product)
                    .quantity(itemReq.getQuantity())
                    .unitPrice(product.getPrice())
                    .subtotal(itemSubtotal)
                    .note(itemReq.getNote())
                    .status(OrderItem.ItemStatus.ACTIVE)
                    .build();
        }).collect(Collectors.toList());

        subtotal = items.stream()
                .map(OrderItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        if (isDeliveryOrder) {
            deliveryFee = shippingFeeService.calculate(subtotal, request.getDeliveryAddress());
        }

        BigDecimal total = subtotal.add(deliveryFee);

        order.setItems(items);
        order.setSubtotalAmount(subtotal);
        order.setTotalAmount(total);

        if (table != null) {
            table.setStatus(CafeTable.TableStatus.OCCUPIED);
            cafeTableRepository.save(table);
        }

        Order savedOrder = orderRepository.save(order);
        realtimeEventService.publish(
                "ORDER_CREATED",
                savedOrder.getId(),
                savedOrder.getTable() != null ? savedOrder.getTable().getId() : null,
                "Đơn mới đã được tạo"
        );

        // Gửi thông báo đẩy đến tất cả nhân viên có push token
        try {
            String msg = "Có đơn mới tại " + (savedOrder.getTable() != null ? savedOrder.getTable().getTableName() : "mang đi");
            List<User> staffList = userRepository.findStaffWithPushTokens();
            for (User staff : staffList) {
                pushNotificationService.sendNotification(
                    staff.getPushToken(),
                    "Đơn hàng mới!",
                    msg,
                    Map.of("orderId", savedOrder.getId().toString())
                );
            }
        } catch (Exception ex) {
            // Log và bỏ qua lỗi gửi push để không ảnh hưởng luồng chính
        }

        return toResponse(savedOrder);
    }

    @Transactional
    public OrderResponse addOrderItem(Integer orderId, AddOrderItemRequest request) {
        Order order = getEditableOrder(orderId);

        Product product = productRepository.findById(request.getProductId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy sản phẩm"));

        OrderItem existingItem = order.getItems().stream()
                .filter(i -> i.getProduct().getId().equals(request.getProductId())
                        && i.getStatus() == OrderItem.ItemStatus.ACTIVE)
                .findFirst()
                .orElse(null);

        if (existingItem != null) {
            int newQuantity = existingItem.getQuantity() + request.getQuantity();
            existingItem.setQuantity(newQuantity);
            existingItem.setUnitPrice(product.getPrice());
            existingItem.setSubtotal(product.getPrice().multiply(BigDecimal.valueOf(newQuantity)));
            if (request.getNote() != null && !request.getNote().isBlank()) {
                existingItem.setNote(request.getNote());
            }
        } else {
            OrderItem newItem = OrderItem.builder()
                    .order(order)
                    .product(product)
                    .quantity(request.getQuantity())
                    .unitPrice(product.getPrice())
                    .subtotal(product.getPrice().multiply(BigDecimal.valueOf(request.getQuantity())))
                    .note(request.getNote())
                    .status(OrderItem.ItemStatus.ACTIVE)
                    .build();
            order.getItems().add(newItem);
        }

        recalculateOrderTotal(order);
        Order savedOrder = orderRepository.save(order);
        realtimeEventService.publish(
                "ORDER_ITEM_ADDED",
                savedOrder.getId(),
                savedOrder.getTable() != null ? savedOrder.getTable().getId() : null,
                "Đơn đã thêm món"
        );
        return toResponse(savedOrder);
    }

    @Transactional
    public OrderResponse updateOrderItem(Integer orderId, Integer itemId, UpdateOrderItemRequest request) {
        Order order = getEditableOrder(orderId);
        OrderItem item = orderItemRepository.findByIdAndOrderId(itemId, orderId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy món trong đơn"));

        if (item.getStatus() == OrderItem.ItemStatus.CANCELLED) {
            throw new RuntimeException("Món đã hủy, không thể chỉnh sửa");
        }

        item.setQuantity(request.getQuantity());
        item.setSubtotal(item.getUnitPrice().multiply(BigDecimal.valueOf(request.getQuantity())));
        item.setNote(request.getNote());

        recalculateOrderTotal(order);
        Order savedOrder = orderRepository.save(order);
        realtimeEventService.publish(
                "ORDER_ITEM_UPDATED",
                savedOrder.getId(),
                savedOrder.getTable() != null ? savedOrder.getTable().getId() : null,
                "Đơn đã cập nhật món"
        );
        return toResponse(savedOrder);
    }

    @Transactional
    public OrderResponse cancelOrderItem(Integer orderId, Integer itemId, CancelOrderItemRequest request) {
        Order order = getEditableOrder(orderId);
        OrderItem item = orderItemRepository.findByIdAndOrderId(itemId, orderId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy món trong đơn"));

        if (item.getStatus() == OrderItem.ItemStatus.CANCELLED) {
            throw new RuntimeException("Món đã được hủy trước đó");
        }

        item.setStatus(OrderItem.ItemStatus.CANCELLED);
        item.setCancelReason(request.getReason());
        item.setSubtotal(BigDecimal.ZERO);

        recalculateOrderTotal(order);

        long activeCount = order.getItems().stream()
                .filter(i -> i.getStatus() == OrderItem.ItemStatus.ACTIVE)
                .count();

        if (activeCount == 0) {
            order.setStatus(Order.OrderStatus.CANCELLED);
            if (order.getTable() != null) {
                CafeTable table = order.getTable();
                table.setStatus(CafeTable.TableStatus.EMPTY);
                cafeTableRepository.save(table);
            }
        }

        Order savedOrder = orderRepository.save(order);
        realtimeEventService.publish(
                "ORDER_ITEM_CANCELLED",
                savedOrder.getId(),
                savedOrder.getTable() != null ? savedOrder.getTable().getId() : null,
                "Đơn đã hủy món"
        );
        return toResponse(savedOrder);
    }

    public List<OrderResponse> getAllOrders() {
        return orderRepository.findAllByOrderByCreatedAtDesc()
                .stream().map(this::toResponse).collect(Collectors.toList());
    }

        public List<OrderResponse> getMyOrders(String username) {
                return orderRepository.findByUserUsernameOrderByCreatedAtDesc(username)
                                .stream().map(this::toResponse).collect(Collectors.toList());
        }

    public OrderResponse getById(Integer id) {
        return toResponse(orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng")));
    }

    @Transactional
    public OrderResponse updateStatus(Integer id, String status) {
        Order order = orderRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng"));
                Order.OrderStatus nextStatus = Order.OrderStatus.valueOf(status.toUpperCase());

                if (nextStatus == Order.OrderStatus.COMPLETED) {
                        Payment payment = paymentRepository.findByOrderId(order.getId()).orElse(null);
                        if (payment == null || payment.getStatus() != Payment.PaymentStatus.SUCCESS) {
                                throw new RuntimeException("Đơn hàng chưa được thanh toán");
                        }
                }

                order.setStatus(nextStatus);

        if (order.getStatus() == Order.OrderStatus.CANCELLED && order.getTable() != null) {
            CafeTable table = order.getTable();
            table.setStatus(CafeTable.TableStatus.EMPTY);
            cafeTableRepository.save(table);
        }

        Order savedOrder = orderRepository.save(order);
        realtimeEventService.publish(
                "ORDER_STATUS_CHANGED",
                savedOrder.getId(),
                savedOrder.getTable() != null ? savedOrder.getTable().getId() : null,
                "Đơn đổi trạng thái: " + savedOrder.getStatus().name()
        );

        // Gửi thông báo đẩy đến khách hàng về cập nhật đơn
        try {
            User customer = savedOrder.getUser();
            if (customer != null && customer.getPushToken() != null) {
                String title = "Cập nhật đơn hàng #" + savedOrder.getId();
                String body = "";
                switch (savedOrder.getStatus()) {
                    case PROCESSING:
                        body = "Món uống của bạn đang được pha chế.";
                        break;
                    case COMPLETED:
                        body = "Món uống đã hoàn thành! Vui lòng nhận nước tại quầy.";
                        break;
                    case CANCELLED:
                        body = "Đơn hàng của bạn đã bị hủy.";
                        break;
                    default:
                        body = "Trạng thái đơn hàng của bạn đã đổi thành: " + savedOrder.getStatus().name();
                }
                pushNotificationService.sendNotification(
                    customer.getPushToken(),
                    title,
                    body,
                    Map.of("orderId", savedOrder.getId().toString())
                );
            }
        } catch (Exception ex) {
            // Bỏ qua lỗi gửi push để không làm lỗi luồng nghiệp vụ
        }

        return toResponse(savedOrder);
    }

    private Order getEditableOrder(Integer orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng"));

        if (order.getStatus() == Order.OrderStatus.COMPLETED || order.getStatus() == Order.OrderStatus.CANCELLED) {
            throw new RuntimeException("Đơn hàng đã hoàn tất hoặc đã hủy, không thể chỉnh sửa món");
        }
        return order;
    }

    private void recalculateOrderTotal(Order order) {
        BigDecimal total = order.getItems().stream()
                .filter(i -> i.getStatus() == OrderItem.ItemStatus.ACTIVE)
                .map(OrderItem::getSubtotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        order.setTotalAmount(total);
    }

    private OrderResponse toResponse(Order order) {
        List<OrderResponse.OrderItemResponse> itemResponses = order.getItems() == null ? List.of() :
                order.getItems().stream().map(i -> OrderResponse.OrderItemResponse.builder()
                        .id(i.getId())
                        .productId(i.getProduct().getId())
                        .productName(i.getProduct().getName())
                        .quantity(i.getQuantity())
                        .unitPrice(i.getUnitPrice())
                        .subtotal(i.getSubtotal())
                        .note(i.getNote())
                        .status(i.getStatus() != null ? i.getStatus().name() : "ACTIVE")
                        .cancelReason(i.getCancelReason())
                        .build()).collect(Collectors.toList());

        return OrderResponse.builder()
                .id(order.getId())
                .createdBy(order.getUser().getFullName())
                .tableId(order.getTable() != null ? order.getTable().getId() : null)
                .tableName(order.getTable() != null ? order.getTable().getTableName() : null)
                .tableCode(order.getTable() != null ? order.getTable().getTableCode() : null)
                .customerName(order.getCustomerName())
                .customerPhone(order.getCustomerPhone())
                .deliveryAddress(order.getDeliveryAddress())
                .subtotalAmount(order.getSubtotalAmount())
                .deliveryFee(order.getDeliveryFee())
                .status(order.getStatus().name())
                .totalAmount(order.getTotalAmount())
                .note(order.getNote())
                .createdAt(order.getCreatedAt())
                .items(itemResponses)
                .build();
    }
}
