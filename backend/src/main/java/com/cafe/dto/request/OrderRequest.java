package com.cafe.dto.request;

import jakarta.validation.constraints.*;
import lombok.*;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class OrderRequest {

    private Integer tableId;

    private String note;

    private String customerName;

    private String customerPhone;

    private String deliveryAddress;

    private java.math.BigDecimal deliveryFee;

    @NotEmpty(message = "Đơn hàng phải có ít nhất 1 sản phẩm")
    private List<OrderItemRequest> items;

    @Getter @Setter @NoArgsConstructor @AllArgsConstructor
    public static class OrderItemRequest {
        @NotNull
        private Integer productId;

        @Min(value = 1, message = "Số lượng phải ít nhất là 1")
        private Integer quantity;

        private String note;
    }
}
