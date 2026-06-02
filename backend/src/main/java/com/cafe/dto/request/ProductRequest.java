package com.cafe.dto.request;

import jakarta.validation.constraints.*;
import lombok.*;
import java.math.BigDecimal;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class ProductRequest {

    @NotBlank(message = "Tên sản phẩm không được để trống")
    private String name;

    private String description;

    @NotNull(message = "Giá không được để trống")
    @Min(value = 0, message = "Giá phải lớn hơn 0")
    private BigDecimal price;

    private String imageUrl;

    @NotNull(message = "Danh mục không được để trống")
    private Integer categoryId;

    private Boolean isAvailable = true;
}
