package com.luximel.sistema.shared.util;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import com.luximel.sistema.shared.exception.DomainExceptions.ValidacionException;
import com.luximel.sistema.shared.exception.ErrorCode;

class PhoneNumberTests {

	@ParameterizedTest
	@ValueSource(strings = {
			"+54 9 351 555-0142",
			"54 9 351 5550142",
			"0351 15 555-0142",
			"351 15 555-0142",
			"351 555-0142",
			"3515550142"
	})
	void normalizesArgentineMobileFormats(String raw) {
		assertThat(PhoneNumber.parse(raw).value()).isEqualTo("+5493515550142");
	}

	@Test
	void formatsForDisplay() {
		assertThat(PhoneNumber.parse("351 555-0142").formatted()).isEqualTo("+54 9 351 555-0142");
	}

	@Test
	void equalNumbersAreEqualRegardlessOfInput() {
		assertThat(PhoneNumber.parse("0351 15 555-0142")).isEqualTo(PhoneNumber.parse("+54 9 351 555-0142"));
	}

	@ParameterizedTest
	@ValueSource(strings = {"abc", "123", "+1 202 555 0100"})
	void rejectsInvalidNumbers(String raw) {
		assertThatThrownBy(() -> PhoneNumber.parse(raw))
				.isInstanceOf(ValidacionException.class)
				.satisfies(ex -> assertThat(((ValidacionException) ex).getCodigo()).isEqualTo(ErrorCode.TELEFONO_INVALIDO));
	}

	@Test
	void rejectsNull() {
		assertThatThrownBy(() -> PhoneNumber.parse(null)).isInstanceOf(ValidacionException.class);
	}

}
