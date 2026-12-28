package com.luximel.sistema.core.customer.mapper;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.OffsetDateTime;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.luximel.sistema.core.customer.model.Customer;
import com.luximel.sistema.shared.util.PhoneNumber;

class CustomerMapperTests {

	private final CustomerMapper mapper = new CustomerMapper();

	@Test
	void returnsBothPhoneFormats() {
		var now = OffsetDateTime.now();
		var customer = Customer.builder()
				.id(UUID.randomUUID())
				.name("Marina LÃ³pez")
				.phone(PhoneNumber.parse("351 555-0142"))
				.socialNetworks("@marina")
				.createdAt(now)
				.updatedAt(now)
				.build();

		var response = mapper.toResponse(customer);

		assertThat(response.telefono()).isEqualTo("+54 9 351 555-0142");
		assertThat(response.telefonoE164()).isEqualTo("+5493515550142");
		assertThat(response.nombre()).isEqualTo("Marina LÃ³pez");
	}

	@Test
	void keepsPhoneNullWhenCustomerHasNoPhone() {
		var now = OffsetDateTime.now();
		var customer = Customer.builder()
				.id(UUID.randomUUID())
				.name("Sin telÃ©fono")
				.createdAt(now)
				.updatedAt(now)
				.build();

		var response = mapper.toResponse(customer);

		assertThat(response.telefono()).isNull();
		assertThat(response.telefonoE164()).isNull();
	}

}
