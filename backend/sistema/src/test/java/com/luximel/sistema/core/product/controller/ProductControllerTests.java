package com.luximel.sistema.core.product.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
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

import com.luximel.sistema.core.product.dto.ProductDetailResponse;
import com.luximel.sistema.core.product.dto.ProductVariantResponse;
import com.luximel.sistema.core.product.service.ProductService;
import com.luximel.sistema.shared.config.TraceIdFilter;
import com.luximel.sistema.shared.enums.ProductCategory;
import com.luximel.sistema.shared.exception.DomainExceptions.ConflictoException;
import com.luximel.sistema.shared.exception.DomainExceptions.RecursoNoEncontradoException;
import com.luximel.sistema.shared.exception.DomainExceptions.ValidacionException;
import com.luximel.sistema.shared.exception.ErrorCode;
import com.luximel.sistema.shared.exception.GlobalExceptionHandler;
import com.luximel.sistema.shared.util.PageResponse;

class ProductControllerTests {

	private static final String JSON = MediaType.APPLICATION_JSON_VALUE;

	private ProductService service;
	private MockMvc mvc;
	private final UUID id = UUID.fromString("7a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d");
	private final ProductDetailResponse detail = new ProductDetailResponse(
			id,
			"CH-001",
			"Chomba piqué",
			ProductCategory.INDUMENTARIA,
			true,
			List.of(new ProductVariantResponse(
					UUID.fromString("8b2c3d4e-5f6a-4b7c-9d8e-0f1a2b3c4d5e"),
					"8", 14900, 18900, 14)),
			14,
			OffsetDateTime.parse("2026-12-28T12:00:00-03:00"),
			OffsetDateTime.parse("2026-12-28T12:00:00-03:00"));

	@BeforeEach
	void setUp() {
		service = mock(ProductService.class);
		mvc = MockMvcBuilders.standaloneSetup(new ProductController(service))
				.setControllerAdvice(new GlobalExceptionHandler())
				.addFilter(new TraceIdFilter())
				.build();
	}

	@Test
	void createReturnsCreatedWithLocation() throws Exception {
		when(service.create(any())).thenReturn(detail);

		mvc.perform(post("/api/products").contentType(JSON)
						.content("""
								{"code":"CH-001","name":"Chomba piqué","category":"INDUMENTARIA",
								"variants":[{"size":"8","price":14900,"cardPrice":18900,"stock":14}]}
								"""))
				.andExpect(status().isCreated())
				.andExpect(header().string("Location", "/api/products/" + id))
				.andExpect(jsonPath("$.code").value("CH-001"))
				.andExpect(jsonPath("$.category").value("INDUMENTARIA"))
				.andExpect(jsonPath("$.totalStock").value(14));
	}

	@Test
	void createReturnsConflictForDuplicatedCode() throws Exception {
		when(service.create(any())).thenThrow(new ConflictoException(ErrorCode.CODIGO_DUPLICADO, "CH-001"));

		mvc.perform(post("/api/products").contentType(JSON)
						.content("{\"code\":\"CH-001\",\"name\":\"Chomba\",\"category\":\"INDUMENTARIA\",\"variants\":[]}"))
				.andExpect(status().isConflict())
				.andExpect(jsonPath("$.codigo").value("CODIGO_DUPLICADO"));
	}

	@Test
	void createReturnsUnprocessableForInvalidField() throws Exception {
		when(service.create(any())).thenThrow(new ValidacionException(ErrorCode.VALIDACION_FALLIDA).campo("code"));

		mvc.perform(post("/api/products").contentType(JSON)
						.content("{\"code\":\"ch-001\",\"name\":\"Chomba\",\"category\":\"INDUMENTARIA\",\"variants\":[]}"))
				.andExpect(status().is(422))
				.andExpect(jsonPath("$.campo").value("code"));
	}

	@Test
	void createReturnsUnprocessableForInvalidCategory() throws Exception {
		mvc.perform(post("/api/products").contentType(JSON)
						.content("{\"code\":\"CH-001\",\"name\":\"Chomba\",\"category\":\"OTRA\",\"variants\":[]}"))
				.andExpect(status().is(422))
				.andExpect(jsonPath("$.codigo").value("VALIDACION_FALLIDA"));
	}

	@Test
	void getReturnsProduct() throws Exception {
		when(service.get(id)).thenReturn(detail);

		mvc.perform(get("/api/products/" + id))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.name").value("Chomba piqué"))
				.andExpect(jsonPath("$.variants[0].size").value("8"));
	}

	@Test
	void getReturnsNotFoundForUnknownProduct() throws Exception {
		when(service.get(id)).thenThrow(new RecursoNoEncontradoException(ErrorCode.PRODUCTO_NO_ENCONTRADO, id));

		mvc.perform(get("/api/products/" + id))
				.andExpect(status().isNotFound())
				.andExpect(jsonPath("$.codigo").value("PRODUCTO_NO_ENCONTRADO"));
	}

	@Test
	void getReturnsUnprocessableForInvalidUuid() throws Exception {
		mvc.perform(get("/api/products/no-es-uuid"))
				.andExpect(status().is(422))
				.andExpect(jsonPath("$.codigo").value("VALIDACION_FALLIDA"))
				.andExpect(jsonPath("$.campo").value("id"));
	}

	@Test
	void updateReturnsModifiedProduct() throws Exception {
		when(service.update(eq(id), any())).thenReturn(detail);

		mvc.perform(put("/api/products/" + id).contentType(JSON)
						.content("""
								{"code":"CH-001","name":"Chomba piqué","category":"INDUMENTARIA",
								"variants":[{"size":"8","price":14900,"cardPrice":18900}]}
								"""))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.code").value("CH-001"));
	}

	@Test
	void searchReturnsPageAndPassesFilters() throws Exception {
		when(service.search(eq("chomba"), eq(ProductCategory.INDUMENTARIA), eq(true), eq(1), eq(50)))
				.thenReturn(new PageResponse<>(List.of(detail), 1, 50, 1, 1));

		mvc.perform(get("/api/products")
						.param("q", "chomba")
						.param("category", "INDUMENTARIA")
						.param("active", "true")
						.param("page", "1")
						.param("size", "50"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.contenido[0].code").value("CH-001"))
				.andExpect(jsonPath("$.totalElementos").value(1));
	}

	@Test
	void searchReturnsUnprocessableForInvalidCategory() throws Exception {
		mvc.perform(get("/api/products").param("category", "OTRA"))
				.andExpect(status().is(422))
				.andExpect(jsonPath("$.codigo").value("VALIDACION_FALLIDA"))
				.andExpect(jsonPath("$.campo").value("category"));
	}

	@Test
	void deactivateReturnsUpdatedProduct() throws Exception {
		var deactivated = new ProductDetailResponse(id, "CH-001", "Chomba piqué",
				ProductCategory.INDUMENTARIA, false,
				List.of(new ProductVariantResponse(
						UUID.fromString("8b2c3d4e-5f6a-4b7c-9d8e-0f1a2b3c4d5e"),
						"8", 14900, 18900, 14)),
				14, detail.createdAt(), detail.updatedAt());
		when(service.deactivate(id)).thenReturn(deactivated);

		mvc.perform(post("/api/products/" + id + "/deactivation"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.active").value(false));
		verify(service).deactivate(id);
	}

	@Test
	void activateReturnsUpdatedProduct() throws Exception {
		when(service.activate(id)).thenReturn(detail);

		mvc.perform(post("/api/products/" + id + "/activation"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.active").value(true));
		verify(service).activate(id);
	}

}
