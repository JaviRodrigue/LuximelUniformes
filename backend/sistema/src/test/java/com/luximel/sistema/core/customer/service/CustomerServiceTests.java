package com.luximel.sistema.core.customer.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;

import com.luximel.sistema.core.customer.dto.CustomerCreateRequest;
import com.luximel.sistema.core.customer.dto.CustomerDeleteRequest;
import com.luximel.sistema.core.customer.dto.CustomerUpdateRequest;
import com.luximel.sistema.core.customer.event.CustomerCreated;
import com.luximel.sistema.core.customer.event.CustomerDeleted;
import com.luximel.sistema.core.customer.event.CustomerUpdated;
import com.luximel.sistema.core.customer.mapper.CustomerMapper;
import com.luximel.sistema.core.customer.model.Customer;
import com.luximel.sistema.core.customer.repository.CustomerRepository;
import com.luximel.sistema.shared.exception.DomainExceptions.ConflictoException;
import com.luximel.sistema.shared.exception.DomainExceptions.DominioException;
import com.luximel.sistema.shared.exception.DomainExceptions.RecursoNoEncontradoException;
import com.luximel.sistema.shared.exception.DomainExceptions.ValidacionException;
import com.luximel.sistema.shared.exception.ErrorCode;
import com.luximel.sistema.shared.util.PhoneNumber;

class CustomerServiceTests {

	private CustomerRepository repository;
	private ApplicationEventPublisher events;
	private CustomerService service;

	@BeforeEach
	void setUp() {
		repository = mock(CustomerRepository.class);
		events = mock(ApplicationEventPublisher.class);
		Clock clock = Clock.fixed(Instant.parse("2026-12-28T12:00:00Z"), ZoneOffset.UTC);
		service = new CustomerService(repository, new CustomerMapper(), events, clock);
	}

	@Test
	void createsCustomerAndPublishesEvent() {
		when(repository.saveAndFlush(any(Customer.class))).thenAnswer(inv -> inv.getArgument(0));

		var response = service.create(new CustomerCreateRequest("Marina López", "351 555-0142", null));

		assertThat(response.phoneE164()).isEqualTo("+5493515550142");
		verify(events).publishEvent(any(CustomerCreated.class));
	}

	@Test
	void rejectsDuplicatedPhoneOnCreate() {
		when(repository.existsByPhone(PhoneNumber.parse("351 555-0142"))).thenReturn(true);

		assertThatThrownBy(() -> service.create(new CustomerCreateRequest("Otra persona", "351 555-0142", null)))
				.isInstanceOf(ConflictoException.class)
				.satisfies(ex -> assertThat(((DominioException) ex).getCodigo()).isEqualTo(ErrorCode.CLIENTE_DUPLICADO));
		verify(repository, never()).saveAndFlush(any());
	}

	@Test
	void createsCustomerWithoutPhoneWithoutCheckingDuplicates() {
		when(repository.saveAndFlush(any(Customer.class))).thenAnswer(inv -> inv.getArgument(0));

		var response = service.create(new CustomerCreateRequest("Sin teléfono", "  ", null));

		assertThat(response.phone()).isNull();
		verify(repository, never()).existsByPhone(any());
	}

	@ParameterizedTest
	@ValueSource(strings = {" ", "A", "A\tB\u0007"})
	void rejectsInvalidName(String name) {
		assertThatThrownBy(() -> service.create(new CustomerCreateRequest(name, null, null)))
				.isInstanceOf(ValidacionException.class)
				.satisfies(ex -> assertThat(((DominioException) ex).getCampo()).isEqualTo("name"));
		verify(repository, never()).saveAndFlush(any());
	}

	@Test
	void rejectsNameLongerThan120Characters() {
		assertThatThrownBy(() -> service.create(new CustomerCreateRequest("A".repeat(121), null, null)))
				.isInstanceOf(ValidacionException.class);
	}

	@Test
	void rejectsNullName() {
		assertThatThrownBy(() -> service.create(new CustomerCreateRequest(null, null, null)))
				.isInstanceOf(ValidacionException.class);
	}

	@Test
	void rejectsSocialNetworksLongerThan200Characters() {
		assertThatThrownBy(() -> service.create(new CustomerCreateRequest("Marina", null, "a".repeat(201))))
				.isInstanceOf(ValidacionException.class)
				.satisfies(ex -> assertThat(((DominioException) ex).getCampo()).isEqualTo("socialNetworks"));
	}

	@Test
	void updateFailsWhenCustomerDoesNotExist() {
		var id = UUID.randomUUID();
		when(repository.findById(id)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.update(id, new CustomerUpdateRequest("Nombre", null, null)))
				.isInstanceOf(RecursoNoEncontradoException.class);
	}

	@Test
	void updatePublishesEventWithPreviousAndNewValues() {
		var id = UUID.randomUUID();
		when(repository.findById(id)).thenReturn(Optional.of(customer(id, "Marina", "351 555-0142")));
		when(repository.existsByPhoneAndIdNot(PhoneNumber.parse("351 555-0199"), id)).thenReturn(false);
		when(repository.saveAndFlush(any(Customer.class))).thenAnswer(inv -> inv.getArgument(0));

		service.update(id, new CustomerUpdateRequest("Marina López", "351 555-0199", null));

		var captor = ArgumentCaptor.forClass(CustomerUpdated.class);
		verify(events).publishEvent(captor.capture());
		assertThat(captor.getValue().nombreAnterior()).isEqualTo("Marina");
		assertThat(captor.getValue().nombreNuevo()).isEqualTo("Marina López");
		assertThat(captor.getValue().telefonoNuevo()).isEqualTo("+54 9 351 555-0199");
	}

	@Test
	void deleteRequiresExactConfirmation() {
		var id = UUID.randomUUID();

		assertThatThrownBy(() -> service.delete(id, new CustomerDeleteRequest("Eliminar")))
				.isInstanceOf(ValidacionException.class)
				.satisfies(ex -> assertThat(((DominioException) ex).getCodigo())
						.isEqualTo(ErrorCode.CONFIRMACION_ELIMINAR_INVALIDA));
		verify(repository, never()).findById(any());
	}

	@Test
	void deleteRemovesCustomerAndPublishesEvent() {
		var id = UUID.randomUUID();
		when(repository.findById(id)).thenReturn(Optional.of(customer(id, "Marina", null)));

		service.delete(id, new CustomerDeleteRequest("eliminar"));

		verify(repository).delete(any(Customer.class));
		verify(events).publishEvent(any(CustomerDeleted.class));
	}

	@Test
	void searchClampsPageSizeToMaximum() {
		when(repository.search(anyString(), isNull(), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));

		service.search("", 0, 500);

		ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
		verify(repository).search(eq("%%"), isNull(), captor.capture());
		assertThat(captor.getValue().getPageSize()).isEqualTo(100);
	}

	@Test
	void searchUsesDefaultPageSizeWhenNotPositive() {
		when(repository.search(anyString(), isNull(), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));

		service.search("", 0, 0);

		ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
		verify(repository).search(eq("%%"), isNull(), captor.capture());
		assertThat(captor.getValue().getPageSize()).isEqualTo(20);
	}

	@Test
	void searchUsesDigitsAsPhonePattern() {
		when(repository.search(anyString(), anyString(), any(Pageable.class))).thenReturn(new PageImpl<>(List.of()));

		service.search("555-01", 0, 20);

		verify(repository).search(eq("%555-01%"), eq("%55501%"), any(Pageable.class));
	}

	private static Customer customer(UUID id, String name, String phone) {
		OffsetDateTime now = OffsetDateTime.now();
		return Customer.builder()
				.id(id)
				.name(name)
				.phone(phone == null ? null : PhoneNumber.parse(phone))
				.createdAt(now)
				.updatedAt(now)
				.build();
	}

}
