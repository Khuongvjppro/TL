package com.cafe.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class PaymentRequest {

    @NotNull(message = "orderId là bắt buộc")
    private Integer orderId;

    @NotNull(message = "payment method là bắt buộc")
    private String method;

    private BigDecimal amount;

    private String transactionRef;
}
