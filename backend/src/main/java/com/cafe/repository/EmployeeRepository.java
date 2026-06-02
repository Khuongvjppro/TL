package com.cafe.repository;

import com.cafe.entity.Employee;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EmployeeRepository extends JpaRepository<Employee, Integer> {
    Optional<Employee> findByUserId(Integer userId);
    boolean existsByUserId(Integer userId);
    boolean existsByEmployeeCode(String employeeCode);
    List<Employee> findAllByOrderByCreatedAtDesc();
}
