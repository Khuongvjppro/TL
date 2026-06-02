package com.cafe.service;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;

@Service
public class ShippingFeeService {

    private static final BigDecimal FREE_SHIP_THRESHOLD = BigDecimal.valueOf(120000);
    private static final BigDecimal INNER_CITY_FEE = BigDecimal.valueOf(15000);
    private static final BigDecimal NEARBY_FEE = BigDecimal.valueOf(20000);
    private static final BigDecimal FAR_FEE = BigDecimal.valueOf(30000);
    private static final BigDecimal DEFAULT_FEE = BigDecimal.valueOf(25000);

    public BigDecimal calculate(BigDecimal subtotalAmount, String deliveryAddress) {
        if (subtotalAmount != null && subtotalAmount.compareTo(FREE_SHIP_THRESHOLD) >= 0) {
            return BigDecimal.ZERO;
        }

        String normalized = deliveryAddress == null ? "" : deliveryAddress.toLowerCase();

        if (containsAny(normalized, "quận 1", "q1", "quận 3", "q3", "quận 5", "q5", "quận 10", "q10", "phú nhuận", "bình thạnh", "gò vấp", "tân bình")) {
            return INNER_CITY_FEE;
        }

        if (containsAny(normalized, "quận 7", "q7", "quận 8", "q8", "quận 12", "q12", "tân phú", "bình tân", "thủ đức", "tp thủ đức", "nhà bè", "hóc môn")) {
            return NEARBY_FEE;
        }

        if (containsAny(normalized, "củ chi", "cần giờ", "long an", "dĩ an", "thủ dầu một", "biên hòa", "bình dương")) {
            return FAR_FEE;
        }

        return DEFAULT_FEE;
    }

    private boolean containsAny(String text, String... values) {
        for (String value : values) {
            if (text.contains(value)) return true;
        }
        return false;
    }
}