package com.cafe.dto.response;

import lombok.*;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class LoginResponse {
    private String token;
    private String tokenType = "Bearer";
    private Integer userId;
    private String username;
    private String fullName;
    private String role;
}
