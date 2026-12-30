package com.luximel.sistema.core.product.dto;

import java.util.UUID;

public record ProductVariantResponse(
		UUID id,
		String size,
		int price,
		int cardPrice,
		int stock) {

}
