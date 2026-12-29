package com.luximel.sistema.core.customer.controller;

import java.net.URI;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.luximel.sistema.core.customer.dto.CustomerCreateRequest;
import com.luximel.sistema.core.customer.dto.CustomerDeleteRequest;
import com.luximel.sistema.core.customer.dto.CustomerDetailResponse;
import com.luximel.sistema.core.customer.dto.CustomerUpdateRequest;
import com.luximel.sistema.core.customer.service.CustomerService;
import com.luximel.sistema.shared.util.PageResponse;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/customers")
@RequiredArgsConstructor
public class CustomerController {

	private final CustomerService customerService;

	@PostMapping
	public ResponseEntity<CustomerDetailResponse> create(@RequestBody CustomerCreateRequest request) {
		CustomerDetailResponse created = customerService.create(request);
		return ResponseEntity.created(URI.create("/api/customers/" + created.id())).body(created);
	}

	@GetMapping("/{id}")
	public CustomerDetailResponse get(@PathVariable UUID id) {
		return customerService.get(id);
	}

	@PutMapping("/{id}")
	public CustomerDetailResponse update(@PathVariable UUID id, @RequestBody CustomerUpdateRequest request) {
		return customerService.update(id, request);
	}

	@GetMapping
	public PageResponse<CustomerDetailResponse> search(
			@RequestParam(name = "q", required = false) String q,
			@RequestParam(name = "page", defaultValue = "0") int page,
			@RequestParam(name = "size", defaultValue = "20") int size) {
		return customerService.search(q, page, size);
	}

	@PostMapping("/{id}/deletion")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable UUID id, @RequestBody(required = false) CustomerDeleteRequest request) {
		customerService.delete(id, request);
	}

}
