package com.cafe.repository;

import com.cafe.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Integer> {
    Optional<Payment> findByOrderId(Integer orderId);
    boolean existsByOrderId(Integer orderId);
    List<Payment> findAllByOrderByPaidAtDesc();

    interface HourlyRevenueProjection {
        Integer getHour();
        BigDecimal getTotalRevenue();
    }

    interface DailyRevenueProjection {
        String getDay();
        BigDecimal getTotalRevenue();
    }

    interface MonthlyRevenueProjection {
        Integer getMonth();
        BigDecimal getTotalRevenue();
    }

    @Query("SELECT COALESCE(SUM(p.amount), 0) FROM Payment p WHERE p.status = 'SUCCESS' AND p.paidAt BETWEEN :start AND :end")
    BigDecimal sumSuccessfulRevenue(@Param("start") LocalDateTime start,
                                    @Param("end") LocalDateTime end);

    @Query(value = """
            SELECT
                HOUR(p.paid_at) AS hour,
                COALESCE(SUM(p.amount), 0) AS totalRevenue
            FROM payments p
            WHERE p.status = 'SUCCESS'
                AND p.paid_at BETWEEN :start AND :end
            GROUP BY HOUR(p.paid_at)
            ORDER BY HOUR(p.paid_at)
            """, nativeQuery = true)
    List<HourlyRevenueProjection> sumRevenueByHour(@Param("start") LocalDateTime start,
                                                   @Param("end") LocalDateTime end);

    @Query(value = """
            SELECT
                DATE(p.paid_at) AS day,
                COALESCE(SUM(p.amount), 0) AS totalRevenue
            FROM payments p
            WHERE p.status = 'SUCCESS'
                AND p.paid_at BETWEEN :start AND :end
            GROUP BY DATE(p.paid_at)
            ORDER BY DATE(p.paid_at)
            """, nativeQuery = true)
    List<DailyRevenueProjection> sumRevenueByDay(@Param("start") LocalDateTime start,
                                                 @Param("end") LocalDateTime end);

    @Query(value = """
            SELECT
                MONTH(p.paid_at) AS month,
                COALESCE(SUM(p.amount), 0) AS totalRevenue
            FROM payments p
            WHERE p.status = 'SUCCESS'
                AND p.paid_at BETWEEN :start AND :end
            GROUP BY MONTH(p.paid_at)
            ORDER BY MONTH(p.paid_at)
            """, nativeQuery = true)
    List<MonthlyRevenueProjection> sumRevenueByMonth(@Param("start") LocalDateTime start,
                                                     @Param("end") LocalDateTime end);
}
