package com.cafe.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class VnpayCreateRequest {
    @NotNull(message = "orderId là bắt buộc")
    private Integer orderId;
}
