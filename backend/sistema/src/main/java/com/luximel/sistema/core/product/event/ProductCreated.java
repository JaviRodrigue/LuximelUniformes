package com.luximel.sistema.core.product.event;

import java.util.UUID;

import com.luximel.sistema.shared.enums.ProductCategory;

public record ProductCreated(
		UUID id,
		String code,
		String name,
		ProductCategory category) {

}
