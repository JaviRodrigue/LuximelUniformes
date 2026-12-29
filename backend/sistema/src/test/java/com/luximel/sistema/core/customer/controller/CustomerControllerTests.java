package com.luximel.sistema.core.customer.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.luximel.sistema.core.customer.dto.CustomerDetailResponse;
import com.luximel.sistema.core.customer.service.CustomerService;
import com.luximel.sistema.shared.config.TraceIdFilter;
import com.luximel.sistema.shared.exception.DomainExceptions.ConflictoException;
import com.luximel.sistema.shared.exception.DomainExceptions.RecursoNoEncontradoException;
import com.luximel.sistema.shared.exception.DomainExceptions.ValidacionException;
import com.luximel.sistema.shared.exception.ErrorCode;
import com.luximel.sistema.shared.exception.GlobalExceptionHandler;
import com.luximel.sistema.shared.util.PageResponse;

class CustomerControllerTests {

	private static final String JSON = MediaType.APPLICATION_JSON_VALUE;

	private CustomerService service;
	private MockMvc mvc;
	private final UUID id = UUID.fromString("2f6f5b8e-1d7a-4c1e-9d3a-6a1b2c3d4e5f");
	private final CustomerDetailResponse detail = new CustomerDetailResponse(
			id,
			"Marina López",
			"+54 9 351 555-0142",
			"+5493515550142",
			"@marina",
			OffsetDateTime.parse("2026-12-28T12:00:00-03:00"),
			OffsetDateTime.parse("2026-12-28T12:00:00-03:00"));

	@BeforeEach
	void setUp() {
		service = mock(CustomerService.class);
		mvc = MockMvcBuilders.standaloneSetup(new CustomerController(service))
				.setControllerAdvice(new GlobalExceptionHandler())
				.addFilter(new TraceIdFilter())
				.build();
	}

	@Test
	void createReturnsCreatedWithLocation() throws Exception {
		when(service.create(any())).thenReturn(detail);

		mvc.perform(post("/api/customers").contentType(JSON)
						.content("{\"name\":\"Marina López\",\"phone\":\"351 555-0142\",\"socialNetworks\":\"@marina\"}"))
				.andExpect(status().isCreated())
				.andExpect(header().string("Location", "/api/customers/" + id))
				.andExpect(jsonPath("$.phoneE164").value("+5493515550142"));
	}

	@Test
	void createReturnsConflictForDuplicatedPhone() throws Exception {
		when(service.create(any())).thenThrow(new ConflictoException(ErrorCode.CLIENTE_DUPLICADO, "+54 9 351 555-0142"));

		mvc.perform(post("/api/customers").contentType(JSON)
						.content("{\"name\":\"Otra\",\"phone\":\"351 555-0142\"}"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.codigo").value("CLIENTE_DUPLICADO"));
	}

	@Test
	void createReturnsUnprocessableForInvalidName() throws Exception {
		when(service.create(any())).thenThrow(new ValidacionException(ErrorCode.VALIDACION_FALLIDA).campo("name"));

		mvc.perform(post("/api/customers").contentType(JSON).content("{\"name\":\" \"}"))
				.andExpect(status().is(422))
				.andExpect(jsonPath("$.campo").value("name"));
	}

	@Test
	void getReturnsCustomer() throws Exception {
		when(service.get(id)).thenReturn(detail);

		mvc.perform(get("/api/customers/" + id))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("Marina López"));
	}

	@Test
	void getReturnsNotFoundForUnknownCustomer() throws Exception {
		when(service.get(id)).thenThrow(new RecursoNoEncontradoException(ErrorCode.CLIENTE_NO_ENCONTRADO));

		mvc.perform(get("/api/customers/" + id))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.codigo").value("CLIENTE_NO_ENCONTRADO"));
	}

	@Test
	void getReturnsUnprocessableForInvalidUuid() throws Exception {
		mvc.perform(get("/api/customers/no-es-uuid"))
				.andExpect(status().is(422))
				.andExpect(jsonPath("$.codigo").value("VALIDACION_FALLIDA"))
				.andExpect(jsonPath("$.campo").value("id"));
	}

	@Test
	void updateReturnsModifiedCustomer() throws Exception {
		when(service.update(eq(id), any())).thenReturn(detail);

		mvc.perform(put("/api/customers/" + id).contentType(JSON)
						.content("{\"name\":\"Marina López\",\"phone\":\"351 555-0142\"}"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.phone").value("+54 9 351 555-0142"));
	}

	@Test
	void deleteReturnsNoContentWhenConfirmed() throws Exception {
		mvc.perform(post("/api/customers/" + id + "/deletion").contentType(JSON)
						.content("{\"confirmation\":\"eliminar\"}"))
				.andExpect(status().isNoContent());
		verify(service).delete(eq(id), any());
	}

	@Test
	void deleteReturnsUnprocessableWhenConfirmationIsWrong() throws Exception {
		org.mockito.Mockito.doThrow(new ValidacionException(ErrorCode.CONFIRMACION_ELIMINAR_INVALIDA))
				.when(service).delete(eq(id), any());

		mvc.perform(post("/api/customers/" + id + "/deletion").contentType(JSON)
						.content("{\"confirmation\":\"Eliminar\"}"))
				.andExpect(status().is(422))
				.andExpect(jsonPath("$.codigo").value("CONFIRMACION_ELIMINAR_INVALIDA"));
	}

	@Test
	void searchUsesDefaultPagination() throws Exception {
		when(service.search(isNull(), anyInt(), anyInt()))
				.thenReturn(new PageResponse<>(List.of(detail), 0, 20, 1, 1));

		mvc.perform(get("/api/customers"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.contenido[0].name").value("Marina López"))
				.andExpect(jsonPath("$.tamano").value(20));
		verify(service).search(null, 0, 20);
	}

	@Test
	void searchPassesQueryAndPagination() throws Exception {
		when(service.search(anyString(), anyInt(), anyInt()))
				.thenReturn(new PageResponse<>(List.of(), 2, 5, 0, 0));

		mvc.perform(get("/api/customers").param("q", "perez").param("page", "2").param("size", "5"))
				.andExpect(status().isOk());
		verify(service).search("perez", 2, 5);
	}

}
