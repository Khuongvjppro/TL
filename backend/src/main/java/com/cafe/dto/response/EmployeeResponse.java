package com.cafe.dto.response;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EmployeeResponse {
    private Integer id;
    private Integer userId;
    private String fullName;
    private String username;
    private String phone;
    private String role;
    private String employeeCode;
    private String position;
    private LocalDate hireDate;
    private BigDecimal salary;
    private String status;
    private LocalDateTime createdAt;
}
