package com.cafe.repository;

import com.cafe.entity.OrderItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface OrderItemRepository extends JpaRepository<OrderItem, Integer> {

    Optional<OrderItem> findByIdAndOrderId(Integer id, Integer orderId);

    List<OrderItem> findByOrderId(Integer orderId);

    interface TopItemProjection {
        Integer getProductId();
        String getProductName();
        Long getTotalQuantity();
        java.math.BigDecimal getTotalRevenue();
    }

    @Query(value = """
            SELECT
                oi.product_id AS productId,
                p.name AS productName,
                SUM(oi.quantity) AS totalQuantity,
                SUM(oi.subtotal) AS totalRevenue
            FROM order_items oi
            INNER JOIN orders o ON o.id = oi.order_id
            INNER JOIN products p ON p.id = oi.product_id
            WHERE o.status = 'COMPLETED'
                            AND (oi.status = 'ACTIVE' OR oi.status IS NULL)
              AND o.created_at BETWEEN :start AND :end
            GROUP BY oi.product_id, p.name
            ORDER BY SUM(oi.quantity) DESC, SUM(oi.subtotal) DESC
            LIMIT 5
            """, nativeQuery = true)
    List<TopItemProjection> findTopItems(@Param("start") LocalDateTime start,
                                         @Param("end") LocalDateTime end);

        @Query(value = """
                        SELECT
                                oi.product_id AS productId,
                                p.name AS productName,
                                SUM(oi.quantity) AS totalQuantity,
                                SUM(oi.subtotal) AS totalRevenue
                        FROM order_items oi
                        INNER JOIN orders o ON o.id = oi.order_id
                        INNER JOIN products p ON p.id = oi.product_id
                        WHERE o.status = 'COMPLETED'
                            AND (oi.status = 'ACTIVE' OR oi.status IS NULL)
                            AND o.created_at BETWEEN :start AND :end
                        GROUP BY oi.product_id, p.name
                        ORDER BY SUM(oi.subtotal) DESC, SUM(oi.quantity) DESC
                        LIMIT 5
                        """, nativeQuery = true)
        List<TopItemProjection> findTopItemsByRevenue(@Param("start") LocalDateTime start,
                                                                                                    @Param("end") LocalDateTime end);
}
