package com.luximel.sistema.core.product.event;

import java.util.List;
import java.util.UUID;

import com.luximel.sistema.shared.enums.ProductCategory;

public record ProductUpdated(
		UUID id,
		String previousCode,
		String code,
		String previousName,
		String name,
		ProductCategory previousCategory,
		ProductCategory category,
		List<ProductVariantSnapshot> previousVariants,
		List<ProductVariantSnapshot> variants) {

}
