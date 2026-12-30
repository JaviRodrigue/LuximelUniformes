package com.luximel.sistema.core.product.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.OffsetDateTime;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.luximel.sistema.core.product.model.Product;
import com.luximel.sistema.core.product.model.ProductVariant;
import com.luximel.sistema.shared.enums.ProductCategory;

class ProductMapperTests {

	private final ProductMapper mapper = new ProductMapper(new ProductVariantMapper());

	@Test
	void mapsProductWithVariantsOrderedBySizeAndTotalStock() {
		var now = OffsetDateTime.now();
		var product = Product.builder()
				.id(UUID.randomUUID())
				.code("CH-001")
				.name("Chomba piqué")
				.category(ProductCategory.INDUMENTARIA)
				.active(true)
				.createdAt(now)
				.updatedAt(now)
				.build();
		product.addVariant(variant("XL", 5));
		product.addVariant(variant("12", 3));
		product.addVariant(variant("Único", 7));
		product.addVariant(variant("M", 2));
		product.addVariant(variant("8", 1));

		var response = mapper.toResponse(product);

		assertThat(response.variants())
				.extracting(v -> v.size())
				.containsExactly("Único", "8", "12", "M", "XL");
		assertThat(response.totalStock()).isEqualTo(18);
		assertThat(response.category()).isEqualTo(ProductCategory.INDUMENTARIA);
		assertThat(response.active()).isTrue();
	}

	private static ProductVariant variant(String size, int stock) {
		return ProductVariant.builder()
				.id(UUID.randomUUID())
				.size(size)
				.price(1000)
				.cardPrice(1200)
				.stock(stock)
				.build();
	}

}
