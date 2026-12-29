package com.luximel.sistema.core.customer.service;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.Objects;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.luximel.sistema.core.customer.dto.CustomerCreateRequest;
import com.luximel.sistema.core.customer.dto.CustomerDeleteRequest;
import com.luximel.sistema.core.customer.dto.CustomerDetailResponse;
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
import com.luximel.sistema.shared.util.PageResponse;
import com.luximel.sistema.shared.util.PhoneNumber;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class CustomerService {

	private static final String CONFIRMATION_DELETE = "eliminar";
	private static final int DEFAULT_PAGE_SIZE = 20;
	private static final int MAX_PAGE_SIZE = 100;
	private static final int NAME_MIN_LENGTH = 2;
	private static final int NAME_MAX_LENGTH = 120;
	private static final int SOCIAL_NETWORKS_MAX_LENGTH = 200;

	private final CustomerRepository repository;
	private final CustomerMapper mapper;
	private final ApplicationEventPublisher events;
	private final Clock clock;

	@Transactional
	public CustomerDetailResponse create(CustomerCreateRequest request) {

		this.validateData(request.name(), request.socialNetworks());

		PhoneNumber phone = parsePhone(request.phone());
		checkDuplicatedPhone(phone, null);
		OffsetDateTime now = OffsetDateTime.now(clock);
		Customer customer = Customer.builder()
				.id(UUID.randomUUID())
				.name(request.name())
				.phone(phone)
				.socialNetworks(request.socialNetworks())
				.createdAt(now)
				.updatedAt(now)
				.build();
		Customer saved = save(customer);
		events.publishEvent(new CustomerCreated(saved.getId(), saved.getName(), format(phone)));
		return mapper.toResponse(saved);
	}

	@Transactional
	public CustomerDetailResponse update(UUID id, CustomerUpdateRequest request) {

		this.validateData(request.name(), request.socialNetworks());
		
		Customer customer = findById(id);

		PhoneNumber newPhone = parsePhone(request.phone());
		
		checkDuplicatedPhone(newPhone, id);
		String previousName = customer.getName();
		PhoneNumber previousPhone = customer.getPhone();
		customer.setName(request.name());
		customer.setPhone(newPhone);
		customer.setSocialNetworks(request.socialNetworks());
		customer.setUpdatedAt(OffsetDateTime.now(clock));
		Customer saved = save(customer);
		if (!Objects.equals(previousName, saved.getName()) || !Objects.equals(previousPhone, newPhone)) {
			events.publishEvent(new CustomerUpdated(
					id, previousName, saved.getName(), format(previousPhone), format(newPhone)));
		}
		return mapper.toResponse(saved);
	}

	@Transactional
	public void delete(UUID id, CustomerDeleteRequest request) {
		if (request == null || !CONFIRMATION_DELETE.equals(request.confirmation())) {
			throw new ValidacionException(ErrorCode.CONFIRMACION_ELIMINAR_INVALIDA).campo("confirmation");
		}
		Customer customer = findById(id);
		repository.delete(customer);

		// se publica el evento de eliminación del cliente con su ID y nombre. Sirve para la auditoria
		events.publishEvent(new CustomerDeleted(id, customer.getName()));
	}

	@Transactional(readOnly = true)
	public CustomerDetailResponse get(UUID id) {;
		return mapper.toResponse(findById(id));
	}

	@Transactional(readOnly = true)
	public PageResponse<CustomerDetailResponse> search(String text, int page, int size) {

		Pageable pageable = PageRequest.of(Math.max(page, 0), validPageSize(size));
		String term = text == null ? "" : text.trim();
		String namePattern = "%" + escape(term) + "%";
		String digits = term.replaceAll("\\D", "");
		String phonePattern = digits.isEmpty() ? null : "%" + digits + "%";
		return PageResponse.from(repository.search(namePattern, phonePattern, pageable).map(mapper::toResponse));
	}

	//metodo privado para buscar un cliente por su ID, lanzando una excepción si no se encuentra
	private Customer findById(UUID id) {
		return repository.findById(id)
				.orElseThrow(() -> new RecursoNoEncontradoException(ErrorCode.CLIENTE_NO_ENCONTRADO));
	}

	private void validateData(String name, String socialNetworks) {
		if (name == null) {
			throw invalidField("name");
		}
		String trimmed = name.trim();
		if (trimmed.length() < NAME_MIN_LENGTH || trimmed.length() > NAME_MAX_LENGTH || containsControlChars(trimmed)) {
			throw invalidField("name");
		}
		if (socialNetworks != null && socialNetworks.length() > SOCIAL_NETWORKS_MAX_LENGTH) {
			throw invalidField("socialNetworks");
		}
	}

	private static DominioException invalidField(String field) {
		return new ValidacionException(ErrorCode.VALIDACION_FALLIDA).campo(field);
	}

	private static boolean containsControlChars(String value) {
		return value.codePoints().anyMatch(Character::isISOControl);
	}

	private PhoneNumber parsePhone(String raw) {
		return raw == null || raw.isBlank() ? null : PhoneNumber.parse(raw);
	}

	private void checkDuplicatedPhone(PhoneNumber phone, UUID excludedId) {
		if (phone == null) {
			return;
		}
		boolean exists = excludedId == null
				? repository.existsByPhone(phone)
				: repository.existsByPhoneAndIdNot(phone, excludedId);
		if (exists) {
			throw new ConflictoException(ErrorCode.CLIENTE_DUPLICADO, phone.formatted());
		}
	}

	private Customer save(Customer customer) {
		try {
			return repository.saveAndFlush(customer);
		} catch (DataIntegrityViolationException ex) {
			if (customer.getPhone() == null) {
				throw ex;
			}
			throw new ConflictoException(ErrorCode.CLIENTE_DUPLICADO, customer.getPhone().formatted());
		}
	}

	private static int validPageSize(int size) {
		if (size <= 0) {
			return DEFAULT_PAGE_SIZE;
		}
		return Math.min(size, MAX_PAGE_SIZE);
	}

	private static String escape(String term) {
		return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
	}

	private static String format(PhoneNumber phone) {
		return phone == null ? null : phone.formatted();
	}

}
