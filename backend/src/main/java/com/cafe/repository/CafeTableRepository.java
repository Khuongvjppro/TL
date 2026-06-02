package com.cafe.repository;

import com.cafe.entity.CafeTable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CafeTableRepository extends JpaRepository<CafeTable, Integer> {
    List<CafeTable> findByIsActiveTrueOrderByTableCodeAsc();
}
