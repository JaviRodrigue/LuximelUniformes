package com.luximel.sistema.core.product.dto;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import com.luximel.sistema.shared.enums.ProductCategory;

public record ProductDetailResponse(
		UUID id,
		String code,
		String name,
		ProductCategory category,
		boolean active,
		List<ProductVariantResponse> variants,
		int totalStock,
		OffsetDateTime createdAt,
		OffsetDateTime updatedAt) {

}
