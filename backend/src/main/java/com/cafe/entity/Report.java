package com.cafe.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(
    name = "reports",
    uniqueConstraints = @UniqueConstraint(
        name = "uk_reports_period",
        columnNames = {"period_type", "period_start", "period_end"}
    )
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Report {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Enumerated(EnumType.STRING)
    @Column(name = "period_type", nullable = false, length = 20)
    private PeriodType periodType;

    @Column(name = "period_start", nullable = false)
    private LocalDate periodStart;

    @Column(name = "period_end", nullable = false)
    private LocalDate periodEnd;

    @Column(name = "total_revenue", precision = 12, scale = 0)
    private BigDecimal totalRevenue;

    @Column(name = "total_orders")
    private Long totalOrders;

    @Column(name = "completed_orders")
    private Long completedOrders;

    @Column(name = "processing_orders")
    private Long processingOrders;

    @Column(name = "pending_orders")
    private Long pendingOrders;

    @Column(name = "cancelled_orders")
    private Long cancelledOrders;

    @Column(name = "top_item_name", length = 150)
    private String topItemName;

    @Column(name = "generated_at")
    private LocalDateTime generatedAt;

    @PrePersist
    public void prePersist() {
        this.generatedAt = LocalDateTime.now();
    }

    @PreUpdate
    public void preUpdate() {
        this.generatedAt = LocalDateTime.now();
    }

    public enum PeriodType {
        DAILY, MONTHLY, YEARLY, RANGE
    }
}
