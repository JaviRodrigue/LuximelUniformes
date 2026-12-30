package com.luximel.sistema.core.product.validator;

import java.util.regex.Pattern;

import org.springframework.stereotype.Component;

import com.luximel.sistema.shared.enums.ProductCategory;
import com.luximel.sistema.shared.exception.DomainExceptions.DominioException;
import com.luximel.sistema.shared.exception.DomainExceptions.ValidacionException;
import com.luximel.sistema.shared.exception.ErrorCode;

@Component
public class ProductValidator {

	private static final Pattern CODE_PATTERN = Pattern.compile("^[A-Z]{2}-\\d{3}$");
	private static final int NAME_MIN_LENGTH = 2;
	private static final int NAME_MAX_LENGTH = 120;

	public String validateCode(String code) {
		if (code == null) {
			throw invalidField("code");
		}
		String trimmed = code.trim();
		if (!CODE_PATTERN.matcher(trimmed).matches()) {
			throw invalidField("code");
		}
		return trimmed;
	}

	public String validateName(String name) {
		if (name == null) {
			throw invalidField("name");
		}
		String trimmed = name.trim();
		if (trimmed.length() < NAME_MIN_LENGTH
				|| trimmed.length() > NAME_MAX_LENGTH
				|| containsControlChars(trimmed)) {
			throw invalidField("name");
		}
		return trimmed;
	}

	public ProductCategory validateCategory(ProductCategory category) {
		if (category == null) {
			throw invalidField("category");
		}
		return category;
	}

	private static boolean containsControlChars(String value) {
		return value.codePoints().anyMatch(Character::isISOControl);
	}

	private static DominioException invalidField(String field) {
		return new ValidacionException(ErrorCode.VALIDACION_FALLIDA).campo(field);
	}

}
