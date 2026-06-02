package com.cafe.service;

import com.cafe.dto.request.AIChatRequest;
import com.cafe.dto.response.AIChatResponse;
import com.cafe.entity.Product;
import com.cafe.repository.ProductRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.util.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class AIChatService {

    private final ProductRepository productRepository;

    @Value("${gemini.api.key:YOUR_GEMINI_API_KEY}")
    private String apiKey;

    public AIChatResponse getChatResponse(AIChatRequest request) {
        // 1. Kiểm tra API Key đã được cấu hình chưa
        if (apiKey == null || apiKey.trim().isEmpty() || apiKey.contains("YOUR_GEMINI_API_KEY")) {
            return AIChatResponse.builder()
                    .reply("Xin chào! Tính năng Trợ lý AI chưa được cấu hình khóa API (Gemini API Key). Vui lòng thêm `gemini.api.key=mã_key_của_bạn` vào file `application.properties` của Backend để kích hoạt chatbot nhé!")
                    .recommendedProductIds(List.of())
                    .build();
        }

        try {
            // 2. Lấy danh sách sản phẩm để làm ngữ cảnh (context) cho AI
            List<Product> products = productRepository.findByIsAvailableTrue();
            StringBuilder menuBuilder = new StringBuilder();
            menuBuilder.append("Dưới đây là danh sách thực đơn hiện có của quán cafe:\n");
            for (Product p : products) {
                menuBuilder.append(String.format("- ID: %d, Tên: %s, Giá: %sđ, Danh mục: %s, Mô tả: %s\n",
                        p.getId(),
                        p.getName(),
                        p.getPrice() != null ? p.getPrice().toPlainString() : "0",
                        p.getCategory() != null ? p.getCategory().getName() : "Khác",
                        p.getDescription() != null ? p.getDescription().trim() : "Không có mô tả"));
            }

            String systemInstructionText = "Bạn là nhân viên tư vấn ảo (Chatbot) thân thiện, nhiệt tình của quán nước \"The Coffee House\". " +
                    "Nhiệm vụ của bạn là tư vấn các đồ uống/đồ ăn phù hợp dựa trên sở thích, nhu cầu, tâm trạng hoặc sức khỏe của khách hàng.\n\n" +
                    menuBuilder.toString() + "\n" +
                    "Quy tắc phản hồi:\n" +
                    "1. Trả lời bằng tiếng Việt, giọng điệu vui vẻ, lịch sự và ngắn gọn.\n" +
                    "2. CHỈ gợi ý các món ăn/đồ uống có trong danh sách thực đơn được cung cấp ở trên.\n" +
                    "3. Trả về đúng định dạng JSON được cấu trúc theo yêu cầu, bao gồm câu trả lời văn bản ('reply') và danh sách ID của các sản phẩm được gợi ý ('recommendedProductIds').";

            // 3. Xây dựng cấu trúc payload yêu cầu Gemini API
            Map<String, Object> requestBody = new HashMap<>();

            // Xây dựng contents (bao gồm lịch sử chat + tin nhắn mới)
            List<Map<String, Object>> contents = new ArrayList<>();
            if (request.getHistory() != null) {
                for (AIChatRequest.AIChatMessage msg : request.getHistory()) {
                    Map<String, Object> turn = new HashMap<>();
                    turn.put("role", msg.getRole());
                    Map<String, Object> part = new HashMap<>();
                    part.put("text", msg.getText());
                    turn.put("parts", List.of(part));
                    contents.add(turn);
                }
            }

            // Tin nhắn hiện tại của User
            Map<String, Object> currentTurn = new HashMap<>();
            currentTurn.put("role", "user");
            Map<String, Object> currentPart = new HashMap<>();
            currentPart.put("text", request.getMessage());
            currentTurn.put("parts", List.of(currentPart));
            contents.add(currentTurn);
            requestBody.put("contents", contents);

            // Cấu hình System Instruction
            Map<String, Object> systemInstruction = new HashMap<>();
            Map<String, Object> siPart = new HashMap<>();
            siPart.put("text", systemInstructionText);
            systemInstruction.put("parts", List.of(siPart));
            requestBody.put("systemInstruction", systemInstruction);

            // Cấu hình GenerationConfig yêu cầu phản hồi JSON có cấu trúc (Structured Outputs)
            Map<String, Object> generationConfig = new HashMap<>();
            generationConfig.put("responseMimeType", "application/json");

            Map<String, Object> replyProp = new HashMap<>();
            replyProp.put("type", "STRING");
            replyProp.put("description", "Câu trả lời thân thiện của bạn gửi đến khách hàng.");

            Map<String, Object> recommendedIdsProp = new HashMap<>();
            recommendedIdsProp.put("type", "ARRAY");
            Map<String, Object> itemsType = new HashMap<>();
            itemsType.put("type", "INTEGER");
            recommendedIdsProp.put("items", itemsType);
            recommendedIdsProp.put("description", "Danh sách ID sản phẩm từ thực đơn mà bạn đề xuất cho khách hàng. Trả về mảng rỗng [] nếu không gợi ý sản phẩm nào.");

            Map<String, Object> properties = new HashMap<>();
            properties.put("reply", replyProp);
            properties.put("recommendedProductIds", recommendedIdsProp);

            Map<String, Object> responseSchema = new HashMap<>();
            responseSchema.put("type", "OBJECT");
            responseSchema.put("properties", properties);
            responseSchema.put("required", List.of("reply", "recommendedProductIds"));

            generationConfig.put("responseSchema", responseSchema);
            requestBody.put("generationConfig", generationConfig);

            // 4. Thực hiện gọi API
            String url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=" + apiKey;
            
            RestTemplate restTemplate = new RestTemplate();
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            ObjectMapper mapper = new ObjectMapper();
            String requestJson = mapper.writeValueAsString(requestBody);

            HttpEntity<String> entity = new HttpEntity<>(requestJson, headers);
            ResponseEntity<String> response = restTemplate.postForEntity(url, entity, String.class);

            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                // 5. Phân tích kết quả trả về từ Gemini
                JsonNode root = mapper.readTree(response.getBody());
                String responseJsonStr = root.path("candidates")
                        .path(0)
                        .path("content")
                        .path("parts")
                        .path(0)
                        .path("text")
                        .asText();

                JsonNode replyJson = mapper.readTree(responseJsonStr);
                String replyText = replyJson.path("reply").asText();
                
                List<Integer> recommendedIds = new ArrayList<>();
                JsonNode idsNode = replyJson.path("recommendedProductIds");
                if (idsNode.isArray()) {
                    for (JsonNode idNode : idsNode) {
                        recommendedIds.add(idNode.asInt());
                    }
                }

                return AIChatResponse.builder()
                        .reply(replyText)
                        .recommendedProductIds(recommendedIds)
                        .build();
            } else {
                throw new RuntimeException("Phản hồi lỗi từ Gemini API: " + response.getStatusCode());
            }

        } catch (Exception e) {
            log.error("Lỗi khi kết nối hoặc xử lý kết quả với Gemini AI API: ", e);
            return AIChatResponse.builder()
                    .reply("Xin lỗi bạn, trợ lý AI đang gặp sự cố nhỏ trong việc xử lý thông tin. Bạn vui lòng thử lại sau giây lát nhé!")
                    .recommendedProductIds(List.of())
                    .build();
        }
    }
}
