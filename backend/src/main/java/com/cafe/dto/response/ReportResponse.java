package com.cafe.dto.response;

import lombok.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReportResponse {
    private String periodType;
    private String periodLabel;
    private LocalDateTime from;
    private LocalDateTime to;
    private BigDecimal totalRevenue;
    private BigDecimal previousRevenue;
    private long totalOrders;
    private long previousTotalOrders;
    private long completedOrders;
    private long previousCompletedOrders;
    private long processingOrders;
    private long pendingOrders;
    private long cancelledOrders;
    private List<TopItem> topItemsByQuantity;
    private List<TopItem> topItemsByRevenue;
    private List<SeriesPoint> series;

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class TopItem {
        private Integer productId;
        private String productName;
        private Long totalQuantity;
        private BigDecimal totalRevenue;
    }

    @Getter
    @Setter
    @NoArgsConstructor
    @AllArgsConstructor
    @Builder
    public static class SeriesPoint {
        private String label;
        private BigDecimal value;
    }
}
