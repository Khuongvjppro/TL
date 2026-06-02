package com.cafe.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDate;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class EmployeeRequest {

    @NotNull(message = "userId là bắt buộc")
    private Integer userId;

    @NotBlank(message = "employeeCode là bắt buộc")
    private String employeeCode;

    private String position;

    private LocalDate hireDate;

    private BigDecimal salary;

    private String status;
}
