package com.cafe.service;

import com.cafe.websocket.RealtimeEventWebSocketHandler;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class RealtimeEventService {

    private final RealtimeEventWebSocketHandler websocketHandler;
    private final ObjectMapper objectMapper;

    public void publish(String type, Integer orderId, Integer tableId, String message) {
        Map<String, Object> event = new HashMap<>();
        event.put("type", type);
        event.put("orderId", orderId);
        event.put("tableId", tableId);
        event.put("message", message);
        event.put("timestamp", LocalDateTime.now().toString());

        try {
            websocketHandler.broadcast(objectMapper.writeValueAsString(event));
        } catch (JsonProcessingException e) {
            throw new RuntimeException("Không thể serialize realtime event", e);
        }
    }
}
