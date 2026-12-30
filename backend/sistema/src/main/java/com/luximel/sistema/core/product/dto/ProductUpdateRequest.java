package com.luximel.sistema.core.product.dto;

import java.util.List;

import com.luximel.sistema.shared.enums.ProductCategory;

public record ProductUpdateRequest(
		String code,
		String name,
		ProductCategory category,
		List<ProductVariantRequest> variants) {
}
