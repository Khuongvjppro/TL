package com.cafe.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor
public class TableStatusUpdateRequest {
    @NotBlank(message = "Trạng thái bàn không được để trống")
    private String status;
}
