package com.luximel.sistema.core.product.mapper;

import java.math.BigInteger;
import java.text.Normalizer;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

import org.springframework.stereotype.Component;

import com.luximel.sistema.core.product.dto.ProductDetailResponse;
import com.luximel.sistema.core.product.dto.ProductVariantResponse;
import com.luximel.sistema.core.product.model.Product;
import com.luximel.sistema.core.product.model.ProductVariant;

import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class ProductMapper {

	private static final List<String> LETTER_SIZES = List.of("S", "M", "L", "XL", "XXL");
	private static final Comparator<String> SIZE_COMPARATOR = ProductMapper::compareSizes;

	private final ProductVariantMapper variantMapper;

	public ProductDetailResponse toResponse(Product product) {
		List<ProductVariantResponse> variants = product.getVariants().stream()
				.sorted(Comparator.comparing(ProductVariant::getSize, SIZE_COMPARATOR))
				.map(variantMapper::toResponse)
				.toList();

		int totalStock = product.getVariants().stream()
				.mapToInt(ProductVariant::getStock)
				.sum();

		return new ProductDetailResponse(
				product.getId(),
				product.getCode(),
				product.getName(),
				product.getCategory(),
				product.isActive(),
				variants,
				totalStock,
				product.getCreatedAt(),
				product.getUpdatedAt());
	}

	private static int compareSizes(String first, String second) {
		String a = normalize(first);
		String b = normalize(second);
		int groupComparison = Integer.compare(sizeGroup(a), sizeGroup(b));
		if (groupComparison != 0) {
			return groupComparison;
		}
		return switch (sizeGroup(a)) {
			case 1 -> new BigInteger(a).compareTo(new BigInteger(b));
			case 2 -> Integer.compare(LETTER_SIZES.indexOf(a), LETTER_SIZES.indexOf(b));
			default -> a.compareTo(b);
		};
	}

	private static int sizeGroup(String normalizedSize) {
		if (normalizedSize.equals("UNICO")) {
			return 0;
		}
		//con \\d+ comprueba si el talle esta compuesto por unicamente por numeros
		//\\d indica un digito entre 0 y 9, y el + indica que puede haber uno o mas digitos
		if (normalizedSize.matches("\\d+")) {
			return 1;
		}
		//si el talle esta compuesto por letras, se considera un talle de grupo 2
		if (LETTER_SIZES.contains(normalizedSize)) {
			return 2;
		}
		//si no retorno un talle especial
		return 3;
	}

	private static String normalize(String size) {
		String trimmed = size == null ? "" : size.trim();
		return Normalizer.normalize(trimmed, Normalizer.Form.NFD)
				.replaceAll("\\p{M}", "")
				.toUpperCase(Locale.ROOT);
	}

}
