package com.cafe.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.Map;

@Service
@Slf4j
public class PushNotificationService {

    private static final String EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send";

    public void sendNotification(String toToken, String title, String body, Map<String, Object> data) {
        if (toToken == null || toToken.trim().isEmpty() || !toToken.startsWith("ExponentPushToken")) {
            log.warn("Mã push token không hợp lệ: {}", toToken);
            return;
        }

        try {
            RestTemplate restTemplate = new RestTemplate();
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            Map<String, Object> payload = new HashMap<>();
            payload.put("to", toToken);
            payload.put("title", title);
            payload.put("body", body);
            payload.put("sound", "default");
            if (data != null) {
                payload.put("data", data);
            }

            HttpEntity<Map<String, Object>> request = new HttpEntity<>(payload, headers);
            ResponseEntity<String> response = restTemplate.postForEntity(EXPO_PUSH_URL, request, String.class);

            if (response.getStatusCode().is2xxSuccessful()) {
                log.info("Đã gửi thông báo đẩy thành công đến token: {}", toToken);
            } else {
                log.warn("Gửi thông báo đẩy thất bại. HTTP Status: {}, Response: {}", response.getStatusCode(), response.getBody());
            }
        } catch (Exception e) {
            log.error("Lỗi khi gửi thông báo đẩy đến token: " + toToken, e);
        }
    }
}
