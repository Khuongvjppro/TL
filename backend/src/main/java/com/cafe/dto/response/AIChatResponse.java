package com.cafe.dto.response;

import lombok.Builder;
import lombok.Data;
import java.util.List;

@Data
@Builder
public class AIChatResponse {
    private String reply;
    private List<Integer> recommendedProductIds;
}
