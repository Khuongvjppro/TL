package com.cafe.repository;

import com.cafe.entity.Report;
import com.cafe.entity.Report.PeriodType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Optional;

public interface ReportRepository extends JpaRepository<Report, Integer> {
    Optional<Report> findByPeriodTypeAndPeriodStartAndPeriodEnd(
            PeriodType periodType,
            LocalDate periodStart,
            LocalDate periodEnd
    );
}
