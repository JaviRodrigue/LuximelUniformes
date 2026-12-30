package com.luximel.sistema.core.product.service;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.luximel.sistema.core.product.dto.ProductCreateRequest;
import com.luximel.sistema.core.product.dto.ProductDetailResponse;
import com.luximel.sistema.core.product.dto.ProductUpdateRequest;
import com.luximel.sistema.core.product.event.ProductActivated;
import com.luximel.sistema.core.product.event.ProductCreated;
import com.luximel.sistema.core.product.event.ProductDeactivated;
import com.luximel.sistema.core.product.event.ProductUpdated;
import com.luximel.sistema.core.product.event.ProductVariantSnapshot;
import com.luximel.sistema.core.product.mapper.ProductMapper;
import com.luximel.sistema.core.product.model.Product;
import com.luximel.sistema.core.product.model.ProductVariant;
import com.luximel.sistema.core.product.repository.ProductRepository;
import com.luximel.sistema.core.product.validator.ProductValidator;
import com.luximel.sistema.core.product.validator.ProductVariantValidator;
import com.luximel.sistema.core.product.validator.ProductVariantValidator.ValidatedVariant;
import com.luximel.sistema.shared.enums.ProductCategory;
import com.luximel.sistema.shared.exception.DomainExceptions.ConflictoException;
import com.luximel.sistema.shared.exception.DomainExceptions.RecursoNoEncontradoException;
import com.luximel.sistema.shared.exception.ErrorCode;
import com.luximel.sistema.shared.util.PageResponse;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ProductService {

	private static final int DEFAULT_PAGE_SIZE = 20;
	private static final int MAX_PAGE_SIZE = 100;

	private final ProductRepository repository;
	private final ProductMapper mapper;
	private final ProductValidator productValidator;
	private final ProductVariantValidator variantValidator;
	private final ApplicationEventPublisher events;
	private final Clock clock;

	@Transactional
	public ProductDetailResponse create(ProductCreateRequest request) {
		String code = productValidator.validateCode(request == null ? null : request.code());
		String name = productValidator.validateName(request == null ? null : request.name());
		ProductCategory category = productValidator.validateCategory(request == null ? null : request.category());
		List<ValidatedVariant> variants = variantValidator.validateAll(request == null ? null : request.variants(), true);

		checkDuplicatedCode(code, null);

		OffsetDateTime now = OffsetDateTime.now(clock);

		Product product = Product.builder()
				.id(UUID.randomUUID())
				.code(code)
				.name(name)
				.category(category)
				.active(true)
				.createdAt(now)
				.updatedAt(now)
				.build();

		for (ValidatedVariant variant : variants) {
			product.addVariant(ProductVariant.builder()
					.id(UUID.randomUUID())
					.size(variant.size())
					.price(variant.price())
					.cardPrice(variant.cardPrice())
					.stock(variant.stock())
					.build());
		}

		Product saved = save(product);
		events.publishEvent(new ProductCreated(saved.getId(), saved.getCode(), saved.getName(), saved.getCategory()));
		return mapper.toResponse(saved);
	}

	@Transactional
	public ProductDetailResponse update(UUID id, ProductUpdateRequest request) {
		String code = productValidator.validateCode(request == null ? null : request.code());
		String name = productValidator.validateName(request == null ? null : request.name());
		ProductCategory category = productValidator.validateCategory(request == null ? null : request.category());
		List<ValidatedVariant> variants = variantValidator.validateAll(
				request == null ? null : request.variants(), false);

		Product product = findById(id);
		checkDuplicatedCode(code, id);

		Map<String, ProductVariant> existingBySize = new LinkedHashMap<>();
		for (ProductVariant variant : product.getVariants()) {
			existingBySize.put(variantValidator.normalizeSize(variant.getSize()), variant);
		}
		for (int i = 0; i < variants.size(); i++) {
			ValidatedVariant variant = variants.get(i);
			if (!existingBySize.containsKey(variant.normalizedSize())) {
				variantValidator.validateStockForNewVariant(variant, i);
			}
		}

		String previousCode = product.getCode();
		String previousName = product.getName();
		ProductCategory previousCategory = product.getCategory();
		List<ProductVariantSnapshot> previousVariants = snapshots(product.getVariants());

		product.setCode(code);
		product.setName(name);
		product.setCategory(category);

		Set<String> requestedSizes = new HashSet<>();
		for (ValidatedVariant variant : variants) {
			requestedSizes.add(variant.normalizedSize());
			ProductVariant existing = existingBySize.get(variant.normalizedSize());
			if (existing != null) {
				existing.setSize(variant.size());
				existing.setPrice(variant.price());
				existing.setCardPrice(variant.cardPrice());
			} else {
				product.addVariant(ProductVariant.builder()
						.id(UUID.randomUUID())
						.size(variant.size())
						.price(variant.price())
						.cardPrice(variant.cardPrice())
						.stock(variant.stock())
						.build());
			}
		}
		List<ProductVariant> toRemove = new ArrayList<>();
		for (Map.Entry<String, ProductVariant> entry : existingBySize.entrySet()) {
			if (!requestedSizes.contains(entry.getKey())) {
				toRemove.add(entry.getValue());
			}
		}
		for (ProductVariant variant : toRemove) {
			product.removeVariant(variant);
		}

		product.setUpdatedAt(OffsetDateTime.now(clock));
		Product saved = save(product);

		List<ProductVariantSnapshot> currentVariants = snapshots(saved.getVariants());
		boolean changed = !Objects.equals(previousCode, saved.getCode())
				|| !Objects.equals(previousName, saved.getName())
				|| previousCategory != saved.getCategory()
				|| !previousVariants.equals(currentVariants);
		if (changed) {
			events.publishEvent(new ProductUpdated(
					saved.getId(),
					previousCode, saved.getCode(),
					previousName, saved.getName(),
					previousCategory, saved.getCategory(),
					previousVariants, currentVariants));
		}
		return mapper.toResponse(saved);
	}

	@Transactional
	public ProductDetailResponse deactivate(UUID id) {
		Product product = findById(id);
		if (!product.isActive()) {
			return mapper.toResponse(product);
		}
		product.setActive(false);
		product.setUpdatedAt(OffsetDateTime.now(clock));
		Product saved = repository.saveAndFlush(product);
		events.publishEvent(new ProductDeactivated(saved.getId(), saved.getCode()));
		return mapper.toResponse(saved);
	}

	@Transactional
	public ProductDetailResponse activate(UUID id) {
		Product product = findById(id);
		if (product.isActive()) {
			return mapper.toResponse(product);
		}
		product.setActive(true);
		product.setUpdatedAt(OffsetDateTime.now(clock));
		Product saved = repository.saveAndFlush(product);
		events.publishEvent(new ProductActivated(saved.getId(), saved.getCode()));
		return mapper.toResponse(saved);
	}

	@Transactional(readOnly = true)
	public ProductDetailResponse get(UUID id) {
		return mapper.toResponse(findById(id));
	}

	@Transactional(readOnly = true)
	public PageResponse<ProductDetailResponse> search(
			String text, ProductCategory category, Boolean active, int page, int size) {
		Pageable pageable = PageRequest.of(Math.max(page, 0), validPageSize(size));
		String term = text == null ? "" : text.trim();
		String pattern = "%" + escape(term) + "%";
		String categoryName = category == null ? null : category.name();
		return PageResponse.from(repository.search(pattern, categoryName, active, pageable).map(mapper::toResponse));
	}

	private Product findById(UUID id) {
		return repository.findById(id)
				.orElseThrow(() -> new RecursoNoEncontradoException(ErrorCode.PRODUCTO_NO_ENCONTRADO, id));
	}

	private void checkDuplicatedCode(String code, UUID excludedId) {
		boolean exists = excludedId == null
				? repository.existsByCode(code)
				: repository.existsByCodeAndIdNot(code, excludedId);
		if (exists) {
			throw new ConflictoException(ErrorCode.CODIGO_DUPLICADO, code).campo("code");
		}
	}

	private Product save(Product product) {
		try {
			return repository.saveAndFlush(product);
		} catch (DataIntegrityViolationException ex) {
			throw new ConflictoException(ErrorCode.CODIGO_DUPLICADO, product.getCode()).campo("code");
		}
	}

	private List<ProductVariantSnapshot> snapshots(List<ProductVariant> variants) {
		return variants.stream()
				.sorted(Comparator.comparing(variant -> variantValidator.normalizeSize(variant.getSize())))
				.map(variant -> new ProductVariantSnapshot(variant.getSize(), variant.getPrice(), variant.getCardPrice()))
				.toList();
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

}
