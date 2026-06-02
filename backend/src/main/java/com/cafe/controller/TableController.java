package com.cafe.controller;

import com.cafe.dto.request.TableStatusUpdateRequest;
import com.cafe.dto.response.TableResponse;
import com.cafe.service.TableService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tables")
@RequiredArgsConstructor
public class TableController {

    private final TableService tableService;

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER','STAFF')")
    public ResponseEntity<List<TableResponse>> getAll() {
        return ResponseEntity.ok(tableService.getAllActiveTables());
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('ADMIN','MANAGER')")
    public ResponseEntity<TableResponse> updateStatus(@PathVariable Integer id,
                                                      @Valid @RequestBody TableStatusUpdateRequest request) {
        return ResponseEntity.ok(tableService.updateStatus(id, request));
    }
}
