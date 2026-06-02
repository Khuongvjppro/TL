package com.cafe.controller;

import com.cafe.dto.request.OrderRequest;
import com.cafe.dto.request.AddOrderItemRequest;
import com.cafe.dto.request.CancelOrderItemRequest;
import com.cafe.dto.request.UpdateOrderItemRequest;
import com.cafe.dto.response.OrderResponse;
import com.cafe.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    // GET /api/orders              - Lấy tất cả đơn hàng
    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','STAFF')")
    public ResponseEntity<List<OrderResponse>> getAll() {
        return ResponseEntity.ok(orderService.getAllOrders());
    }

    // GET /api/orders/my           - Lấy đơn hàng của user hiện tại
    @GetMapping("/my")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','STAFF','CUSTOMER')")
    public ResponseEntity<List<OrderResponse>> getMyOrders(Authentication authentication) {
        String username = authentication.getName();
        return ResponseEntity.ok(orderService.getMyOrders(username));
    }

    // GET /api/orders/{id}         - Lấy đơn hàng theo ID
    @GetMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','STAFF')")
    public ResponseEntity<OrderResponse> getById(@PathVariable Integer id) {
        return ResponseEntity.ok(orderService.getById(id));
    }

    // POST /api/orders             - Tạo đơn hàng mới
    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','STAFF','CUSTOMER')")
    public ResponseEntity<OrderResponse> create(@Valid @RequestBody OrderRequest request,
                                                 Authentication authentication) {
        String username = authentication.getName();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(orderService.createOrder(request, username));
    }

    // POST /api/orders/{id}/items - Thêm món vào đơn đang xử lý
    @PostMapping("/{id}/items")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','STAFF')")
    public ResponseEntity<OrderResponse> addItem(@PathVariable Integer id,
                                                 @Valid @RequestBody AddOrderItemRequest request) {
        return ResponseEntity.ok(orderService.addOrderItem(id, request));
    }

    // PATCH /api/orders/{id}/items/{itemId} - Sửa số lượng/ghi chú món
    @PatchMapping("/{id}/items/{itemId}")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','STAFF')")
    public ResponseEntity<OrderResponse> updateItem(@PathVariable Integer id,
                                                    @PathVariable Integer itemId,
                                                    @Valid @RequestBody UpdateOrderItemRequest request) {
        return ResponseEntity.ok(orderService.updateOrderItem(id, itemId, request));
    }

    // PATCH /api/orders/{id}/items/{itemId}/cancel - Hủy riêng 1 món
    @PatchMapping("/{id}/items/{itemId}/cancel")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','STAFF')")
    public ResponseEntity<OrderResponse> cancelItem(@PathVariable Integer id,
                                                    @PathVariable Integer itemId,
                                                    @RequestBody(required = false) CancelOrderItemRequest request) {
        CancelOrderItemRequest cancelRequest = request == null ? new CancelOrderItemRequest() : request;
        return ResponseEntity.ok(orderService.cancelOrderItem(id, itemId, cancelRequest));
    }

    // PATCH /api/orders/{id}/status?value=COMPLETED
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','STAFF')")
    public ResponseEntity<OrderResponse> updateStatus(@PathVariable Integer id,
                                                       @RequestParam String value) {
        return ResponseEntity.ok(orderService.updateStatus(id, value));
    }
}
