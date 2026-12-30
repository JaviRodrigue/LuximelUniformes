package com.luximel.sistema.core.product.service;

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
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import com.luximel.sistema.core.product.dto.ProductCreateRequest;
import com.luximel.sistema.core.product.dto.ProductUpdateRequest;
import com.luximel.sistema.core.product.dto.ProductVariantRequest;
import com.luximel.sistema.core.product.event.ProductActivated;
import com.luximel.sistema.core.product.event.ProductCreated;
import com.luximel.sistema.core.product.event.ProductDeactivated;
import com.luximel.sistema.core.product.event.ProductUpdated;
import com.luximel.sistema.core.product.mapper.ProductMapper;
import com.luximel.sistema.core.product.mapper.ProductVariantMapper;
import com.luximel.sistema.core.product.model.Product;
import com.luximel.sistema.core.product.model.ProductVariant;
import com.luximel.sistema.core.product.repository.ProductRepository;
import com.luximel.sistema.core.product.validator.ProductValidator;
import com.luximel.sistema.core.product.validator.ProductVariantValidator;
import com.luximel.sistema.shared.enums.ProductCategory;
import com.luximel.sistema.shared.exception.DomainExceptions.ConflictoException;
import com.luximel.sistema.shared.exception.DomainExceptions.DominioException;
import com.luximel.sistema.shared.exception.DomainExceptions.RecursoNoEncontradoException;
import com.luximel.sistema.shared.exception.DomainExceptions.ValidacionException;
import com.luximel.sistema.shared.exception.ErrorCode;

class ProductServiceTests {

	private ProductRepository repository;
	private ApplicationEventPublisher events;
	private ProductService service;

	@BeforeEach
	void setUp() {
		repository = mock(ProductRepository.class);
		events = mock(ApplicationEventPublisher.class);
		Clock clock = Clock.fixed(Instant.parse("2026-12-28T12:00:00Z"), ZoneOffset.UTC);
		service = new ProductService(repository, new ProductMapper(new ProductVariantMapper()),
				new ProductValidator(), new ProductVariantValidator(), events, clock);
	}

	@Test
	void createsProductWithVariantsAndPublishesEvent() {
		when(repository.saveAndFlush(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

		var response = service.create(new ProductCreateRequest(
				"CH-001",
				"Chomba piqué",
				ProductCategory.INDUMENTARIA,
				List.of(
						variant("8", 14900, 18900, 14),
						variant("10", 15900, 19900, 11))));

		assertThat(response.id()).isNotNull();
		assertThat(response.code()).isEqualTo("CH-001");
		assertThat(response.active()).isTrue();
		assertThat(response.variants()).extracting(v -> v.size()).containsExactly("8", "10");
		assertThat(response.totalStock()).isEqualTo(25);
		assertThat(response.createdAt()).isEqualTo(OffsetDateTime.parse("2026-12-28T12:00:00Z"));
		verify(events).publishEvent(any(ProductCreated.class));
	}

	@Test
	void rejectsDuplicatedCodeOnCreate() {
		when(repository.existsByCode("CH-001")).thenReturn(true);

		assertThatThrownBy(() -> service.create(new ProductCreateRequest(
				"CH-001", "Chomba", ProductCategory.INDUMENTARIA,
				List.of(variant("8", 1000, 1000, 1)))))
				.isInstanceOf(ConflictoException.class)
				.satisfies(ex -> assertThat(((DominioException) ex).getCodigo()).isEqualTo(ErrorCode.CODIGO_DUPLICADO));
		verify(repository, never()).saveAndFlush(any());
	}

	@Test
	void rejectsDuplicatedSizeInsideProduct() {
		assertThatThrownBy(() -> service.create(new ProductCreateRequest(
				"CH-001", "Chomba", ProductCategory.INDUMENTARIA,
				List.of(variant("S", 1000, 1000, 1), variant("s", 1000, 1000, 1)))))
				.isInstanceOf(ValidacionException.class)
				.satisfies(ex -> assertThat(((DominioException) ex).getCodigo()).isEqualTo(ErrorCode.TALLE_DUPLICADO));
	}

	@Test
	void rejectsCardPriceLowerThanPrice() {
		assertThatThrownBy(() -> service.create(new ProductCreateRequest(
				"CH-001", "Chomba", ProductCategory.INDUMENTARIA,
				List.of(variant("8", 2000, 1500, 1)))))
				.isInstanceOf(ValidacionException.class)
				.satisfies(ex -> {
					var dominio = (DominioException) ex;
					assertThat(dominio.getCodigo()).isEqualTo(ErrorCode.PRECIO_TARJETA_INVALIDO);
					assertThat(dominio.getCampo()).isEqualTo("variants[0].cardPrice");
				});
	}

	@Test
	void rejectsInvalidCodeEmptyVariantsAndMissingCategory() {
		assertValidationField(new ProductCreateRequest("ch-001", "Chomba", ProductCategory.INDUMENTARIA,
				List.of(variant("8", 1000, 1000, 1))), "code");
		assertValidationField(new ProductCreateRequest("CH-001", "Chomba", ProductCategory.INDUMENTARIA,
				List.of()), "variants");
		assertValidationField(new ProductCreateRequest("CH-001", "Chomba", null,
				List.of(variant("8", 1000, 1000, 1))), "category");
	}

	@Test
	void rejectsMissingStockOnCreate() {
		assertValidationField(new ProductCreateRequest(
				"CH-001", "Chomba", ProductCategory.INDUMENTARIA,
				List.of(variant("8", 1000, 1000, null))), "variants[0].stock");
	}

	@Test
	void updateKeepsVariantIdAndStockAndSynchronizesVariants() {
		var product = existingProduct();
		var originalVariant = product.getVariants().get(0);
		when(repository.findById(product.getId())).thenReturn(Optional.of(product));
		when(repository.existsByCodeAndIdNot("CH-002", product.getId())).thenReturn(false);
		when(repository.saveAndFlush(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

		var response = service.update(product.getId(), new ProductUpdateRequest(
				"CH-002", "Chomba nueva", ProductCategory.LIBRERIA,
				List.of(
						variant("8", 2000, 2500, 999),
						variant("10", 3000, 3500, 4))));

		assertThat(response.code()).isEqualTo("CH-002");
		assertThat(response.name()).isEqualTo("Chomba nueva");
		assertThat(response.category()).isEqualTo(ProductCategory.LIBRERIA);
		assertThat(response.variants()).extracting(v -> v.size()).containsExactly("8", "10");
		var updatedEight = response.variants().get(0);
		assertThat(updatedEight.id()).isEqualTo(originalVariant.getId());
		assertThat(updatedEight.stock()).isEqualTo(5);
		assertThat(updatedEight.price()).isEqualTo(2000);
		assertThat(updatedEight.cardPrice()).isEqualTo(2500);
		assertThat(response.variants().get(1).stock()).isEqualTo(4);
		assertThat(response.totalStock()).isEqualTo(9);

		var eventCaptor = ArgumentCaptor.forClass(ProductUpdated.class);
		verify(events).publishEvent(eventCaptor.capture());
		var event = eventCaptor.getValue();
		assertThat(event.previousCode()).isEqualTo("CH-001");
		assertThat(event.code()).isEqualTo("CH-002");
		assertThat(event.previousVariants()).extracting(v -> v.size()).containsExactlyInAnyOrder("8", "12");
		assertThat(event.variants()).extracting(v -> v.size()).containsExactlyInAnyOrder("8", "10");
	}

	@Test
	void updateRejectsDuplicatedCode() {
		var product = existingProduct();
		when(repository.findById(product.getId())).thenReturn(Optional.of(product));
		when(repository.existsByCodeAndIdNot("CH-002", product.getId())).thenReturn(true);

		assertThatThrownBy(() -> service.update(product.getId(), new ProductUpdateRequest(
				"CH-002", "Chomba", ProductCategory.INDUMENTARIA,
				List.of(variant("8", 1000, 1000, 1)))))
				.isInstanceOf(ConflictoException.class)
				.satisfies(ex -> assertThat(((DominioException) ex).getCodigo()).isEqualTo(ErrorCode.CODIGO_DUPLICADO));
		verify(repository, never()).saveAndFlush(any());
	}

	@Test
	void updateRequiresStockForNewVariant() {
		var product = existingProduct();
		when(repository.findById(product.getId())).thenReturn(Optional.of(product));
		when(repository.existsByCodeAndIdNot("CH-001", product.getId())).thenReturn(false);

		assertThatThrownBy(() -> service.update(product.getId(), new ProductUpdateRequest(
				"CH-001", "Chomba", ProductCategory.INDUMENTARIA,
				List.of(
						variant("8", 1000, 1000, null),
						variant("10", 1000, 1000, null)))))
				.isInstanceOf(ValidacionException.class)
				.satisfies(ex -> assertThat(((DominioException) ex).getCampo()).isEqualTo("variants[1].stock"));
		verify(repository, never()).saveAndFlush(any());
	}

	@Test
	void updateWithoutChangesDoesNotPublishEvent() {
		var product = existingProduct();
		when(repository.findById(product.getId())).thenReturn(Optional.of(product));
		when(repository.existsByCodeAndIdNot("CH-001", product.getId())).thenReturn(false);
		when(repository.saveAndFlush(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

		service.update(product.getId(), new ProductUpdateRequest(
				"CH-001", "Chomba piqué", ProductCategory.INDUMENTARIA,
				List.of(
						variant("8", 14900, 18900, null),
						variant("12", 16900, 21900, null))));

		verify(events, never()).publishEvent(any());
	}

	@Test
	void deactivatesAndActivatesProductPublishingEvents() {
		var product = existingProduct();
		when(repository.findById(product.getId())).thenReturn(Optional.of(product));
		when(repository.saveAndFlush(any(Product.class))).thenAnswer(inv -> inv.getArgument(0));

		var deactivated = service.deactivate(product.getId());
		assertThat(deactivated.active()).isFalse();
		service.deactivate(product.getId());
		verify(events).publishEvent(any(ProductDeactivated.class));

		var activated = service.activate(product.getId());
		assertThat(activated.active()).isTrue();
		service.activate(product.getId());
		verify(events).publishEvent(any(ProductActivated.class));
	}

	@Test
	void getFailsWhenProductDoesNotExist() {
		UUID id = UUID.randomUUID();
		when(repository.findById(id)).thenReturn(Optional.empty());

		assertThatThrownBy(() -> service.get(id))
				.isInstanceOf(RecursoNoEncontradoException.class)
				.satisfies(ex -> assertThat(((DominioException) ex).getCodigo()).isEqualTo(ErrorCode.PRODUCTO_NO_ENCONTRADO));
	}

	@Test
	void searchNormalizesPaginationAndEscapesWildcards() {
		when(repository.search(anyString(), any(), any(), any(Pageable.class)))
				.thenReturn(new PageImpl<>(List.of(), PageRequest.of(0, 100), 0));

		service.search(" CH_0% ", ProductCategory.INDUMENTARIA, true, -3, 500);

		var pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
		verify(repository).search(eq("%CH\\_0\\%%"), eq("INDUMENTARIA"), eq(true), pageableCaptor.capture());
		assertThat(pageableCaptor.getValue().getPageNumber()).isZero();
		assertThat(pageableCaptor.getValue().getPageSize()).isEqualTo(100);
	}

	@Test
	void searchUsesDefaultsWithoutTextCategoryOrActiveFilter() {
		when(repository.search(anyString(), any(), any(), any(Pageable.class)))
				.thenReturn(new PageImpl<>(List.of(), PageRequest.of(0, 20), 0));

		service.search(null, null, null, 0, 0);

		var pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
		verify(repository).search(eq("%%"), isNull(), isNull(), pageableCaptor.capture());
		assertThat(pageableCaptor.getValue().getPageSize()).isEqualTo(20);
	}

	private void assertValidationField(ProductCreateRequest request, String field) {
		assertThatThrownBy(() -> service.create(request))
				.isInstanceOf(ValidacionException.class)
				.satisfies(ex -> {
					var dominio = (DominioException) ex;
					assertThat(dominio.getCodigo()).isEqualTo(ErrorCode.VALIDACION_FALLIDA);
					assertThat(dominio.getCampo()).isEqualTo(field);
				});
	}

	private static ProductVariantRequest variant(String size, Integer price, Integer cardPrice, Integer stock) {
		return new ProductVariantRequest(size, price, cardPrice, stock);
	}

	private static Product existingProduct() {
		var now = OffsetDateTime.parse("2026-12-01T10:00:00Z");
		var product = Product.builder()
				.id(UUID.randomUUID())
				.code("CH-001")
				.name("Chomba piqué")
				.category(ProductCategory.INDUMENTARIA)
				.active(true)
				.variants(new ArrayList<>())
				.createdAt(now)
				.updatedAt(now)
				.build();
		product.addVariant(ProductVariant.builder()
				.id(UUID.randomUUID()).size("8").price(14900).cardPrice(18900).stock(5).build());
		product.addVariant(ProductVariant.builder()
				.id(UUID.randomUUID()).size("12").price(16900).cardPrice(21900).stock(3).build());
		return product;
	}

}
