package com.cafe.service;

import com.cafe.dto.request.EmployeeRequest;
import com.cafe.dto.response.EmployeeResponse;
import com.cafe.dto.response.UserResponse;
import com.cafe.entity.Employee;
import com.cafe.entity.User;
import com.cafe.repository.EmployeeRepository;
import com.cafe.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class EmployeeService {

    private final EmployeeRepository employeeRepository;
    private final UserRepository userRepository;

    public List<EmployeeResponse> getAll() {
        return employeeRepository.findAllByOrderByCreatedAtDesc()
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public List<UserResponse> getUnassignedUsers() {
        return userRepository.findUnassignedStaffAndManagers()
                .stream()
                .map(user -> UserResponse.builder()
                        .id(user.getId())
                        .username(user.getUsername())
                        .fullName(user.getFullName())
                        .role(user.getRole().getName())
                        .build())
                .collect(Collectors.toList());
    }

    public EmployeeResponse getById(Integer id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy nhân viên"));
        return toResponse(employee);
    }

    @Transactional
    public EmployeeResponse create(EmployeeRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản người dùng"));

        if (employeeRepository.existsByUserId(user.getId())) {
            throw new RuntimeException("Người dùng này đã có hồ sơ nhân viên");
        }

        if (employeeRepository.existsByEmployeeCode(request.getEmployeeCode())) {
            throw new RuntimeException("Mã nhân viên đã tồn tại");
        }

        Employee employee = Employee.builder()
                .user(user)
                .employeeCode(request.getEmployeeCode().trim())
                .position(request.getPosition())
                .hireDate(request.getHireDate())
                .salary(request.getSalary())
                .status(parseStatus(request.getStatus()))
                .build();

        return toResponse(employeeRepository.save(employee));
    }

    @Transactional
    public EmployeeResponse update(Integer id, EmployeeRequest request) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy nhân viên"));

        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new RuntimeException("Không tìm thấy tài khoản người dùng"));

        Employee employeeByUser = employeeRepository.findByUserId(user.getId()).orElse(null);
        if (employeeByUser != null && !employeeByUser.getId().equals(employee.getId())) {
            throw new RuntimeException("Người dùng này đã gắn với nhân viên khác");
        }

        if (!employee.getEmployeeCode().equalsIgnoreCase(request.getEmployeeCode().trim())
                && employeeRepository.existsByEmployeeCode(request.getEmployeeCode().trim())) {
            throw new RuntimeException("Mã nhân viên đã tồn tại");
        }

        employee.setUser(user);
        employee.setEmployeeCode(request.getEmployeeCode().trim());
        employee.setPosition(request.getPosition());
        employee.setHireDate(request.getHireDate());
        employee.setSalary(request.getSalary());
        employee.setStatus(parseStatus(request.getStatus()));

        return toResponse(employeeRepository.save(employee));
    }

    @Transactional
    public void delete(Integer id) {
        Employee employee = employeeRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy nhân viên"));
        employeeRepository.delete(employee);
    }

    private Employee.EmployeeStatus parseStatus(String status) {
        if (status == null || status.isBlank()) {
            return Employee.EmployeeStatus.ACTIVE;
        }
        return Employee.EmployeeStatus.valueOf(status.trim().toUpperCase());
    }

    private EmployeeResponse toResponse(Employee employee) {
        return EmployeeResponse.builder()
                .id(employee.getId())
                .userId(employee.getUser().getId())
                .fullName(employee.getUser().getFullName())
                .username(employee.getUser().getUsername())
                .phone(employee.getUser().getPhone())
                .role(employee.getUser().getRole().getName())
                .employeeCode(employee.getEmployeeCode())
                .position(employee.getPosition())
                .hireDate(employee.getHireDate())
                .salary(employee.getSalary())
                .status(employee.getStatus().name())
                .createdAt(employee.getCreatedAt())
                .build();
    }
}
