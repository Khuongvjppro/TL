package com.cafe.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PaymentResponse {
    private Integer id;
    private Integer orderId;
    private String orderStatus;
    private String method;
    private String status;
    private BigDecimal amount;
    private String transactionRef;
    private LocalDateTime paidAt;
}
