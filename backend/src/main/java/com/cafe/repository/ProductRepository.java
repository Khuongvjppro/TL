package com.cafe.repository;

import com.cafe.entity.Product;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ProductRepository extends JpaRepository<Product, Integer> {
    List<Product> findByCategoryId(Integer categoryId);
    List<Product> findByIsAvailableTrue();
    List<Product> findByNameContainingIgnoreCase(String name);
}
