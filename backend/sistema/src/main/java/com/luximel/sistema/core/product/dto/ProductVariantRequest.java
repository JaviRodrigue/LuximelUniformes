package com.luximel.sistema.core.product.dto;

public record ProductVariantRequest(
		String size,
		Integer price,
		Integer cardPrice,
		Integer stock) {

}
