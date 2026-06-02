package com.cafe.dto.response;

import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class OrderResponse {
    private Integer id;
    private String createdBy;
    private Integer tableId;
    private String tableName;
    private String tableCode;
    private String customerName;
    private String customerPhone;
    private String deliveryAddress;
    private BigDecimal subtotalAmount;
    private BigDecimal deliveryFee;
    private String status;
    private BigDecimal totalAmount;
    private String note;
    private LocalDateTime createdAt;
    private List<OrderItemResponse> items;

    @Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
    public static class OrderItemResponse {
        private Integer id;
        private Integer productId;
        private String productName;
        private Integer quantity;
        private BigDecimal unitPrice;
        private BigDecimal subtotal;
        private String note;
        private String status;
        private String cancelReason;
    }
}
