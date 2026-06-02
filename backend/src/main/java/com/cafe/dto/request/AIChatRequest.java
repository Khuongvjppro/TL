package com.cafe.dto.request;

import lombok.Data;
import java.util.List;

@Data
public class AIChatRequest {
    private String message;
    private List<AIChatMessage> history;

    @Data
    public static class AIChatMessage {
        private String role; // "user" or "model"
        private String text;
    }
}
