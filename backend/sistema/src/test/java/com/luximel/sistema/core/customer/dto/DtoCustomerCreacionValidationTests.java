package com.luximel.sistema.core.customer.dto;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import jakarta.validation.Validation;
import jakarta.validation.Validator;

class DtoCustomerCreacionValidationTests {

	private static Validator validator;

	@BeforeAll
	static void setUp() {
		validator = Validation.buildDefaultValidatorFactory().getValidator();
	}

	@Test
	void acceptsValidRequest() {
		var request = new CustomerCreateRequest("Marina LÃ³pez", "351 555-0142", "@marina");

		assertThat(validator.validate(request)).isEmpty();
	}

	@Test
	void rejectsBlankName() {
		var request = new CustomerCreateRequest(" ", null, null);

		assertThat(validator.validate(request)).isNotEmpty()
				.allSatisfy(v -> assertThat(v.getPropertyPath().toString()).isEqualTo("nombre"));
	}

	@Test
	void rejectsNameShorterThanTwoCharacters() {
		var request = new CustomerCreateRequest("A", null, null);

		assertThat(validator.validate(request)).hasSize(1);
	}

	@Test
	void rejectsNameLongerThan120Characters() {
		var request = new CustomerCreateRequest("A".repeat(121), null, null);

		assertThat(validator.validate(request)).hasSize(1);
	}

	@Test
	void rejectsSocialNetworksLongerThan200Characters() {
		var request = new CustomerCreateRequest("Marina", null, "a".repeat(201));

		assertThat(validator.validate(request)).extracting(v -> v.getPropertyPath().toString())
				.containsExactly("redesSociales");
	}

}
