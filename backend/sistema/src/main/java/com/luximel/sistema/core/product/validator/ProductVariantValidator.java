package com.luximel.sistema.core.product.validator;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Component;

import com.luximel.sistema.core.product.dto.ProductVariantRequest;
import com.luximel.sistema.shared.exception.DomainExceptions.DominioException;
import com.luximel.sistema.shared.exception.DomainExceptions.ValidacionException;
import com.luximel.sistema.shared.exception.ErrorCode;

@Component
public class ProductVariantValidator {

	private static final int SIZE_MIN_LENGTH = 1;
	private static final int SIZE_MAX_LENGTH = 10;

	public List<ValidatedVariant> validateAll(List<ProductVariantRequest> variants, boolean requireStock) {
		if (variants == null || variants.isEmpty()) {
			throw invalidField("variants");
		}
		List<ValidatedVariant> validatedVariants = new ArrayList<>();
		Set<String> seenSizes = new HashSet<>();
		for (int i = 0; i < variants.size(); i++) {
			ProductVariantRequest variant = variants.get(i);
			if (variant == null) {
				throw invalidField("variants[" + i + "]");
			}
			String prefix = "variants[" + i + "]";
			String size = validateSize(variant.size(), prefix + ".size");
			int price = validatePrice(variant.price(), prefix + ".price");
			int cardPrice = validateCardPrice(variant.cardPrice(), price, prefix + ".cardPrice");
			if (requireStock && variant.stock() == null) {
				throw invalidField(prefix + ".stock");
			}
			String normalizedSize = normalizeSize(size);
			if (!seenSizes.add(normalizedSize)) {
				throw new ValidacionException(ErrorCode.TALLE_DUPLICADO, size).campo(prefix + ".size");
			}
			validatedVariants.add(new ValidatedVariant(size, normalizedSize, price, cardPrice, variant.stock()));
		}
		return validatedVariants;
	}

	public void validateStockForNewVariant(ValidatedVariant variant, int index) {
		if (variant.stock() == null) {
			throw invalidField("variants[" + index + "].stock");
		}
	}

	public String normalizeSize(String size) {
		String trimmed = size == null ? "" : size.trim();
		return Normalizer.normalize(trimmed, Normalizer.Form.NFD)
				.replaceAll("\\p{M}", "")
				.toUpperCase(Locale.ROOT);
	}

	private static String validateSize(String size, String field) {
		if (size == null) {
			throw invalidField(field);
		}
		String trimmed = size.trim();
		if (trimmed.length() < SIZE_MIN_LENGTH
				|| trimmed.length() > SIZE_MAX_LENGTH
				|| containsControlChars(trimmed)) {
			throw invalidField(field);
		}
		return trimmed;
	}

	private static int validatePrice(Integer price, String field) {
		if (price == null || price <= 0) {
			throw invalidField(field);
		}
		return price;
	}

	private static int validateCardPrice(Integer cardPrice, int price, String field) {
		if (cardPrice == null || cardPrice <= 0) {
			throw invalidField(field);
		}
		if (cardPrice < price) {
			throw new ValidacionException(ErrorCode.PRECIO_TARJETA_INVALIDO).campo(field);
		}
		return cardPrice;
	}

	private static boolean containsControlChars(String value) {
		return value.codePoints().anyMatch(Character::isISOControl);
	}

	private static DominioException invalidField(String field) {
		return new ValidacionException(ErrorCode.VALIDACION_FALLIDA).campo(field);
	}

	public record ValidatedVariant(
			String size,
			String normalizedSize,
			int price,
			int cardPrice,
			Integer stock) {

	}

}
