package com.cafe.service;

import com.cafe.dto.request.TableStatusUpdateRequest;
import com.cafe.dto.response.TableResponse;
import com.cafe.entity.CafeTable;
import com.cafe.repository.CafeTableRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class TableService {

    private final CafeTableRepository cafeTableRepository;

    public List<TableResponse> getAllActiveTables() {
        return cafeTableRepository.findByIsActiveTrueOrderByTableCodeAsc()
                .stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    @Transactional
    public TableResponse updateStatus(Integer tableId, TableStatusUpdateRequest request) {
        CafeTable table = cafeTableRepository.findById(tableId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy bàn"));

        table.setStatus(CafeTable.TableStatus.valueOf(request.getStatus().toUpperCase()));
        return toResponse(cafeTableRepository.save(table));
    }

    private TableResponse toResponse(CafeTable table) {
        return TableResponse.builder()
                .id(table.getId())
                .tableCode(table.getTableCode())
                .tableName(table.getTableName())
                .capacity(table.getCapacity())
                .status(table.getStatus().name())
                .qrToken(table.getQrToken())
                .isActive(table.getIsActive())
                .build();
    }
}
