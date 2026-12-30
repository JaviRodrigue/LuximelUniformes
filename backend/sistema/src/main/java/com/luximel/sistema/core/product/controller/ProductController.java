package com.luximel.sistema.core.product.controller;

import java.net.URI;
import java.util.UUID;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.luximel.sistema.core.product.dto.ProductCreateRequest;
import com.luximel.sistema.core.product.dto.ProductDetailResponse;
import com.luximel.sistema.core.product.dto.ProductUpdateRequest;
import com.luximel.sistema.core.product.service.ProductService;
import com.luximel.sistema.shared.enums.ProductCategory;
import com.luximel.sistema.shared.util.PageResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {

	private final ProductService productService;

	@PostMapping
	public ResponseEntity<ProductDetailResponse> create(@RequestBody ProductCreateRequest request) {
		ProductDetailResponse created = productService.create(request);
		return ResponseEntity.created(URI.create("/api/products/" + created.id())).body(created);
	}

	@GetMapping("/{id}")
	public ProductDetailResponse get(@PathVariable UUID id) {
		return productService.get(id);
	}

	@PutMapping("/{id}")
	public ProductDetailResponse update(@PathVariable UUID id, @RequestBody ProductUpdateRequest request) {
		return productService.update(id, request);
	}

	@GetMapping
	public PageResponse<ProductDetailResponse> search(
			@RequestParam(name = "q", required = false) String q,
			@RequestParam(name = "category", required = false) ProductCategory category,
			@RequestParam(name = "active", required = false) Boolean active,
			@RequestParam(name = "page", defaultValue = "0") int page,
			@RequestParam(name = "size", defaultValue = "20") int size) {
		return productService.search(q, category, active, page, size);
	}

	@PostMapping("/{id}/deactivation")
	public ProductDetailResponse deactivate(@PathVariable UUID id) {
		return productService.deactivate(id);
	}

	@PostMapping("/{id}/activation")
	public ProductDetailResponse activate(@PathVariable UUID id) {
		return productService.activate(id);
	}

}
