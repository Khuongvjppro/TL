package com.cafe.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class AddOrderItemRequest {

    @NotNull(message = "productId là bắt buộc")
    private Integer productId;

    @NotNull(message = "quantity là bắt buộc")
    @Min(value = 1, message = "Số lượng phải >= 1")
    private Integer quantity;

    private String note;
}
