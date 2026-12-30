package com.luximel.sistema.core.product.mapper;

import org.springframework.stereotype.Component;

import com.luximel.sistema.core.product.dto.ProductVariantResponse;
import com.luximel.sistema.core.product.model.ProductVariant;

@Component
public class ProductVariantMapper {

	public ProductVariantResponse toResponse(ProductVariant variant) {
		return new ProductVariantResponse(
				variant.getId(),
				variant.getSize(),
				variant.getPrice(),
				variant.getCardPrice(),
				variant.getStock());
	}

}
