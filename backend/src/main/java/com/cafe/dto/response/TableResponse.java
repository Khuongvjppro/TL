package com.cafe.dto.response;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class TableResponse {
    private Integer id;
    private String tableCode;
    private String tableName;
    private Integer capacity;
    private String status;
    private String qrToken;
    private Boolean isActive;
}
