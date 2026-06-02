package com.cafe.service;

import com.cafe.dto.request.PaymentRequest;
import com.cafe.dto.request.VnpayCreateRequest;
import com.cafe.dto.response.PaymentResponse;
import com.cafe.dto.response.VnpayCreateResponse;
import com.cafe.entity.CafeTable;
import com.cafe.entity.Order;
import com.cafe.entity.Payment;
import com.cafe.repository.CafeTableRepository;
import com.cafe.repository.OrderRepository;
import com.cafe.repository.PaymentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Map;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final OrderRepository orderRepository;
    private final CafeTableRepository cafeTableRepository;
    private final RealtimeEventService realtimeEventService;
    private final VnpayService vnpayService;
    private final PushNotificationService pushNotificationService;

    @Transactional
    public PaymentResponse createPayment(PaymentRequest request) {
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng"));

        if (order.getStatus() == Order.OrderStatus.CANCELLED) {
            throw new RuntimeException("Không thể thanh toán đơn đã hủy");
        }

        if (paymentRepository.existsByOrderId(order.getId())) {
            throw new RuntimeException("Đơn hàng này đã được thanh toán");
        }

        BigDecimal totalAmount = order.getTotalAmount() == null ? BigDecimal.ZERO : order.getTotalAmount();
        BigDecimal paidAmount = request.getAmount() == null ? totalAmount : request.getAmount();

        if (paidAmount.compareTo(totalAmount) != 0) {
            throw new RuntimeException("Số tiền thanh toán phải bằng tổng tiền đơn hàng");
        }

        Payment payment = Payment.builder()
                .order(order)
                .method(Payment.PaymentMethod.valueOf(request.getMethod().toUpperCase()))
                .status(Payment.PaymentStatus.SUCCESS)
                .amount(paidAmount)
                .transactionRef(request.getTransactionRef())
                .build();

        Payment savedPayment = paymentRepository.save(payment);

        order.setStatus(Order.OrderStatus.COMPLETED);
        orderRepository.save(order);

        if (order.getTable() != null) {
            CafeTable table = order.getTable();
            table.setStatus(CafeTable.TableStatus.EMPTY);
            cafeTableRepository.save(table);
        }

        realtimeEventService.publish(
            "PAYMENT_SUCCESS",
            order.getId(),
            order.getTable() != null ? order.getTable().getId() : null,
            "Thanh toán thành công"
        );

        sendPaymentSuccessNotification(order);

        return toResponse(savedPayment);
    }

    @Transactional
    public VnpayCreateResponse createVnpayPayment(VnpayCreateRequest request, String ipAddress) {
        Order order = orderRepository.findById(request.getOrderId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng"));

        if (order.getStatus() == Order.OrderStatus.CANCELLED) {
            throw new RuntimeException("Không thể thanh toán đơn đã hủy");
        }

        Payment payment = paymentRepository.findByOrderId(order.getId()).orElse(null);
        if (payment != null && payment.getStatus() == Payment.PaymentStatus.SUCCESS) {
            throw new RuntimeException("Đơn hàng này đã được thanh toán");
        }

        BigDecimal totalAmount = order.getTotalAmount() == null ? BigDecimal.ZERO : order.getTotalAmount();
        String txnRef = "ORD" + order.getId();

        if (payment == null) {
            payment = Payment.builder()
                    .order(order)
                    .method(Payment.PaymentMethod.VNPAY)
                    .status(Payment.PaymentStatus.PENDING)
                    .amount(totalAmount)
                    .transactionRef(txnRef)
                    .build();
        } else {
            payment.setMethod(Payment.PaymentMethod.VNPAY);
            payment.setStatus(Payment.PaymentStatus.PENDING);
            payment.setAmount(totalAmount);
            payment.setTransactionRef(txnRef);
        }

        paymentRepository.save(payment);

        String amount = totalAmount.multiply(BigDecimal.valueOf(100)).toBigInteger().toString();
        String orderInfo = "Thanh toan don hang " + order.getId();

        Map<String, String> params = vnpayService.buildDefaultParams(txnRef, amount, ipAddress, orderInfo);
        String paymentUrl = vnpayService.buildPaymentUrl(params);

        return VnpayCreateResponse.builder()
                .orderId(order.getId())
                .txnRef(txnRef)
                .amount(totalAmount)
                .paymentUrl(paymentUrl)
                .build();
    }

    @Transactional
    public Map<String, Object> handleVnpayIpn(Map<String, String> params) {
        boolean valid = vnpayService.verifySignature(params);
        if (!valid) {
            return Map.of("RspCode", "97", "Message", "Invalid signature");
        }

        String txnRef = params.get("vnp_TxnRef");
        String responseCode = params.get("vnp_ResponseCode");
        String transactionStatus = params.get("vnp_TransactionStatus");

        Integer orderId = parseOrderId(txnRef);
        if (orderId == null) {
            return Map.of("RspCode", "01", "Message", "Order not found");
        }

        Payment payment = paymentRepository.findByOrderId(orderId).orElse(null);
        if (payment == null) {
            return Map.of("RspCode", "01", "Message", "Order not found");
        }

        if (payment.getStatus() == Payment.PaymentStatus.SUCCESS) {
            return Map.of("RspCode", "00", "Message", "Already confirmed");
        }

        boolean success = "00".equals(responseCode) && "00".equals(transactionStatus);
        payment.setStatus(success ? Payment.PaymentStatus.SUCCESS : Payment.PaymentStatus.FAILED);
        payment.setMethod(Payment.PaymentMethod.VNPAY);
        payment.setTransactionRef(txnRef);
        paymentRepository.save(payment);

        if (success) {
            Order order = orderRepository.findById(orderId)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng"));
            order.setStatus(Order.OrderStatus.COMPLETED);
            orderRepository.save(order);

            if (order.getTable() != null) {
                CafeTable table = order.getTable();
                table.setStatus(CafeTable.TableStatus.EMPTY);
                cafeTableRepository.save(table);
            }

            realtimeEventService.publish(
                "PAYMENT_SUCCESS",
                order.getId(),
                order.getTable() != null ? order.getTable().getId() : null,
                "Thanh toán thành công"
            );

            sendPaymentSuccessNotification(order);
        }

        return Map.of("RspCode", "00", "Message", "Confirm Success");
    }

    public PaymentResponse getByOrderId(Integer orderId) {
        Payment payment = paymentRepository.findByOrderId(orderId)
                .orElseThrow(() -> new RuntimeException("Chưa có thanh toán cho đơn hàng này"));
        return toResponse(payment);
    }

    public List<PaymentResponse> getAllPayments() {
        return paymentRepository.findAllByOrderByPaidAtDesc()
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    private Integer parseOrderId(String txnRef) {
        if (txnRef == null) return null;
        if (txnRef.startsWith("ORD")) {
            String raw = txnRef.substring(3);
            try {
                return Integer.parseInt(raw);
            } catch (NumberFormatException ex) {
                return null;
            }
        }
        try {
            return Integer.parseInt(txnRef);
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private PaymentResponse toResponse(Payment payment) {
        return PaymentResponse.builder()
                .id(payment.getId())
                .orderId(payment.getOrder().getId())
                .orderStatus(payment.getOrder().getStatus().name())
                .method(payment.getMethod().name())
                .status(payment.getStatus().name())
                .amount(payment.getAmount())
                .transactionRef(payment.getTransactionRef())
                .paidAt(payment.getPaidAt())
                .build();
    }

    private void sendPaymentSuccessNotification(Order order) {
        try {
            if (order.getUser() != null && order.getUser().getPushToken() != null) {
                pushNotificationService.sendNotification(
                    order.getUser().getPushToken(),
                    "Thanh toán thành công!",
                    "Đơn hàng #" + order.getId() + " của bạn đã được thanh toán thành công.",
                    Map.of("orderId", order.getId().toString())
                );
            }
        } catch (Exception ex) {
            // Bỏ qua lỗi gửi push
        }
    }
}
