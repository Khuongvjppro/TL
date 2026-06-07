package com.cafe.service;

import com.cafe.dto.response.ReportResponse;
import com.cafe.entity.Order;
import com.cafe.entity.Report;
import com.cafe.repository.OrderItemRepository;
import com.cafe.repository.OrderRepository;
import com.cafe.repository.PaymentRepository;
import com.cafe.repository.ReportRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Map;
import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ReportService {

    private final OrderRepository orderRepository;
    private final OrderItemRepository orderItemRepository;
    private final PaymentRepository paymentRepository;
    private final ReportRepository reportRepository;

    public ReportResponse getDailyReport(LocalDate date) {
        LocalDate target = date == null ? LocalDate.now() : date;
        LocalDateTime from = target.atStartOfDay();
        LocalDateTime to = target.plusDays(1).atStartOfDay().minusNanos(1);

        return buildReport(Report.PeriodType.DAILY, target.toString(), from, to, true);
    }

    public ReportResponse getMonthlyReport(Integer year, Integer month) {
        YearMonth ym;
        if (year == null || month == null) {
            ym = YearMonth.now();
        } else {
            ym = YearMonth.of(year, month);
        }

        LocalDateTime from = ym.atDay(1).atStartOfDay();
        LocalDateTime to = ym.atEndOfMonth().atTime(23, 59, 59, 999_999_999);

        return buildReport(Report.PeriodType.MONTHLY, ym.toString(), from, to, true);
    }

    public ReportResponse getYearlyReport(Integer year) {
        int targetYear = year == null ? LocalDate.now().getYear() : year;
        LocalDateTime from = LocalDateTime.of(targetYear, 1, 1, 0, 0, 0);
        LocalDateTime to = LocalDateTime.of(targetYear, 12, 31, 23, 59, 59, 999_999_999);

        return buildReport(Report.PeriodType.YEARLY, String.valueOf(targetYear), from, to, true);
    }

    public ReportResponse getRangeReport(LocalDate startDate, LocalDate endDate) {
        LocalDate start = startDate == null ? LocalDate.now().minusDays(6) : startDate;
        LocalDate end = endDate == null ? LocalDate.now() : endDate;

        if (end.isBefore(start)) {
            throw new RuntimeException("Ngày kết thúc phải >= ngày bắt đầu");
        }

        LocalDateTime from = start.atStartOfDay();
        LocalDateTime to = end.plusDays(1).atStartOfDay().minusNanos(1);
        String label = start + " đến " + end;
        return buildReport(Report.PeriodType.RANGE, label, from, to, false);
    }

    @Transactional
    private ReportResponse buildReport(Report.PeriodType periodType,
                                       String periodLabel,
                                       LocalDateTime from,
                                       LocalDateTime to,
                                       boolean persist) {
        BigDecimal totalRevenue = paymentRepository.sumSuccessfulRevenue(from, to);
        if (totalRevenue == null) {
            totalRevenue = BigDecimal.ZERO;
        }

        long totalOrders = orderRepository.countByCreatedAtBetween(from, to);
        long completedOrders = orderRepository.countByStatusAndCreatedAtBetween(
            Order.OrderStatus.COMPLETED, from, to);
        long processingOrders = orderRepository.countByStatusAndCreatedAtBetween(
            Order.OrderStatus.PROCESSING, from, to);
        long pendingOrders = orderRepository.countByStatusAndCreatedAtBetween(
            Order.OrderStatus.PENDING, from, to);
        long cancelledOrders = orderRepository.countByStatusAndCreatedAtBetween(
            Order.OrderStatus.CANCELLED, from, to);

        List<ReportResponse.TopItem> topItemsByQuantity = orderItemRepository.findTopItems(from, to)
                .stream()
                .map(i -> ReportResponse.TopItem.builder()
                        .productId(i.getProductId())
                        .productName(i.getProductName())
                        .totalQuantity(i.getTotalQuantity())
                        .totalRevenue(i.getTotalRevenue())
                        .build())
                .collect(Collectors.toList());

        List<ReportResponse.TopItem> topItemsByRevenue = orderItemRepository.findTopItemsByRevenue(from, to)
                .stream()
                .map(i -> ReportResponse.TopItem.builder()
                        .productId(i.getProductId())
                        .productName(i.getProductName())
                        .totalQuantity(i.getTotalQuantity())
                        .totalRevenue(i.getTotalRevenue())
                        .build())
                .collect(Collectors.toList());

        ComparisonStats previous = buildComparison(periodType, from, to);
        List<ReportResponse.SeriesPoint> series = buildSeries(periodType, from, to);

        if (persist) {
            persistReport(
                periodType,
                from.toLocalDate(),
                to.toLocalDate(),
                totalRevenue,
                totalOrders,
                completedOrders,
                processingOrders,
                pendingOrders,
                cancelledOrders,
                topItemsByRevenue
            );
        }

        return ReportResponse.builder()
            .periodType(periodType.name())
                .periodLabel(periodLabel)
                .from(from)
                .to(to)
                .totalRevenue(totalRevenue)
                .previousRevenue(previous.revenue)
                .totalOrders(totalOrders)
                .previousTotalOrders(previous.totalOrders)
                .completedOrders(completedOrders)
                .previousCompletedOrders(previous.completedOrders)
                .processingOrders(processingOrders)
                .pendingOrders(pendingOrders)
                .cancelledOrders(cancelledOrders)
                .topItemsByQuantity(topItemsByQuantity)
                .topItemsByRevenue(topItemsByRevenue)
                .series(series)
                .build();
    }

    private ComparisonStats buildComparison(Report.PeriodType periodType,
                                            LocalDateTime from,
                                            LocalDateTime to) {
        LocalDateTime prevFrom;
        LocalDateTime prevTo;

        if (periodType == Report.PeriodType.DAILY) {
            prevFrom = from.minusDays(1);
            prevTo = to.minusDays(1);
        } else if (periodType == Report.PeriodType.MONTHLY) {
            prevFrom = from.minusMonths(1);
            prevTo = to.minusMonths(1);
        } else if (periodType == Report.PeriodType.YEARLY) {
            prevFrom = from.minusYears(1);
            prevTo = to.minusYears(1);
        } else {
            long days = ChronoUnit.DAYS.between(from.toLocalDate(), to.toLocalDate()) + 1;
            LocalDate prevEnd = from.toLocalDate().minusDays(1);
            LocalDate prevStart = prevEnd.minusDays(days - 1);
            prevFrom = prevStart.atStartOfDay();
            prevTo = prevEnd.plusDays(1).atStartOfDay().minusNanos(1);
        }

        BigDecimal prevRevenue = paymentRepository.sumSuccessfulRevenue(prevFrom, prevTo);
        if (prevRevenue == null) prevRevenue = BigDecimal.ZERO;

        long prevTotalOrders = orderRepository.countByCreatedAtBetween(prevFrom, prevTo);
        long prevCompletedOrders = orderRepository.countByStatusAndCreatedAtBetween(
            Order.OrderStatus.COMPLETED, prevFrom, prevTo);

        return new ComparisonStats(prevRevenue, prevTotalOrders, prevCompletedOrders);
    }

    private List<ReportResponse.SeriesPoint> buildSeries(Report.PeriodType periodType,
                                                         LocalDateTime from,
                                                         LocalDateTime to) {
        if (periodType == Report.PeriodType.DAILY) {
            Map<Integer, BigDecimal> byHour = new HashMap<>();
            for (PaymentRepository.HourlyRevenueProjection row :
                    paymentRepository.sumRevenueByHour(from, to)) {
                byHour.put(row.getHour(), row.getTotalRevenue());
            }

            List<ReportResponse.SeriesPoint> result = new ArrayList<>();
            for (int hour = 0; hour < 24; hour++) {
                BigDecimal value = byHour.getOrDefault(hour, BigDecimal.ZERO);
                result.add(ReportResponse.SeriesPoint.builder()
                    .label(String.format("%02d:00", hour))
                    .value(value)
                    .build());
            }
            return result;
        }

        if (periodType == Report.PeriodType.YEARLY) {
            Map<Integer, BigDecimal> byMonth = new HashMap<>();
            for (PaymentRepository.MonthlyRevenueProjection row :
                    paymentRepository.sumRevenueByMonth(from, to)) {
                byMonth.put(row.getMonth(), row.getTotalRevenue());
            }

            List<ReportResponse.SeriesPoint> result = new ArrayList<>();
            for (int month = 1; month <= 12; month++) {
                BigDecimal value = byMonth.getOrDefault(month, BigDecimal.ZERO);
                result.add(ReportResponse.SeriesPoint.builder()
                    .label("T" + month)
                    .value(value)
                    .build());
            }
            return result;
        }

        Map<String, BigDecimal> byDay = new HashMap<>();
        for (PaymentRepository.DailyRevenueProjection row :
                paymentRepository.sumRevenueByDay(from, to)) {
            byDay.put(row.getDay(), row.getTotalRevenue());
        }

        List<ReportResponse.SeriesPoint> result = new ArrayList<>();
        LocalDate cursor = from.toLocalDate();
        LocalDate end = to.toLocalDate();
        while (!cursor.isAfter(end)) {
            String key = cursor.toString();
            BigDecimal value = byDay.getOrDefault(key, BigDecimal.ZERO);
            result.add(ReportResponse.SeriesPoint.builder()
                .label(cursor.getDayOfMonth() + "/" + cursor.getMonthValue())
                .value(value)
                .build());
            cursor = cursor.plusDays(1);
        }
        return result;
    }

    private static class ComparisonStats {
        private final BigDecimal revenue;
        private final long totalOrders;
        private final long completedOrders;

        private ComparisonStats(BigDecimal revenue, long totalOrders, long completedOrders) {
            this.revenue = revenue;
            this.totalOrders = totalOrders;
            this.completedOrders = completedOrders;
        }
    }

    private void persistReport(Report.PeriodType periodType,
                               LocalDate periodStart,
                               LocalDate periodEnd,
                               BigDecimal totalRevenue,
                               long totalOrders,
                               long completedOrders,
                               long processingOrders,
                               long pendingOrders,
                               long cancelledOrders,
                               List<ReportResponse.TopItem> topItems) {
        Report report = reportRepository.findByPeriodTypeAndPeriodStartAndPeriodEnd(
                periodType, periodStart, periodEnd).orElseGet(Report::new);

        report.setPeriodType(periodType);
        report.setPeriodStart(periodStart);
        report.setPeriodEnd(periodEnd);
        report.setTotalRevenue(totalRevenue);
        report.setTotalOrders(totalOrders);
        report.setCompletedOrders(completedOrders);
        report.setProcessingOrders(processingOrders);
        report.setPendingOrders(pendingOrders);
        report.setCancelledOrders(cancelledOrders);
        report.setTopItemName(
            topItems.isEmpty() ? null : topItems.get(0).getProductName()
        );

        reportRepository.save(report);
    }
}
