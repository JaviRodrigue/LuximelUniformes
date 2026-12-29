package com.luximel.sistema.core.customer.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.OffsetDateTime;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase.Replace;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;

import com.luximel.sistema.TestcontainersConfiguration;
import com.luximel.sistema.core.customer.model.Customer;
import com.luximel.sistema.shared.util.PhoneNumber;

@DataJpaTest
@AutoConfigureTestDatabase(replace = Replace.NONE)
@Import(TestcontainersConfiguration.class)
class CustomerRepositoryTests {

	@org.springframework.beans.factory.annotation.Autowired
	private CustomerRepository repository;

	@Test
	void findsCustomerByPartialPhoneDigits() {
		save("Marina López", "351 555-0142");
		save("Julián Pérez", "351 555-0110");

		var pagina = repository.search("%zzz%", "%0142%", PageRequest.of(0, 20));

		assertThat(pagina.getContent()).extracting(Customer::getName).containsExactly("Marina López");
	}

	@Test
	void findsCustomerByPartialName() {
		save("Marina López", "351 555-0142");
		save("Julián Pérez", "351 555-0110");

		var pagina = repository.search("%pérez%", null, PageRequest.of(0, 20));

		assertThat(pagina.getContent()).extracting(Customer::getName).containsExactly("Julián Pérez");
	}

	@Test
	void findsCustomerIgnoringAccentsAndCase() {
		save("Julián Pérez", "351 555-0110");

		assertThat(repository.search("%perez%", null, PageRequest.of(0, 20)).getContent())
				.extracting(Customer::getName).containsExactly("Julián Pérez");
		assertThat(repository.search("%JULIAN%", null, PageRequest.of(0, 20)).getContent())
				.extracting(Customer::getName).containsExactly("Julián Pérez");
	}

	@Test
	void rejectsDuplicatedPhoneAtDatabaseLevel() {
		save("Marina López", "351 555-0142");

		assertThatThrownBy(() -> save("Otra persona", "351 555-0142"))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void allowsSeveralCustomersWithoutPhone() {
		save("Sin teléfono uno", null);
		save("Sin teléfono dos", null);

		assertThat(repository.count()).isEqualTo(2);
	}

	private Customer save(String nombre, String telefono) {
		var ahora = OffsetDateTime.now();
		var cliente = Customer.builder()
				.id(UUID.randomUUID())
				.name(nombre)
				.phone(telefono == null ? null : PhoneNumber.parse(telefono))
				.createdAt(ahora)
				.updatedAt(ahora)
				.build();
		return repository.saveAndFlush(cliente);
	}

}
