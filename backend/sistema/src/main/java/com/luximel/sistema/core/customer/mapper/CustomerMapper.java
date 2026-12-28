package com.luximel.sistema.core.customer.mapper;

import org.springframework.stereotype.Component;

import com.luximel.sistema.core.customer.dto.CustomerDetailResponse;
import com.luximel.sistema.core.customer.model.Customer;
import com.luximel.sistema.shared.util.PhoneNumber;

@Component
public class CustomerMapper {

	public CustomerDetailResponse toResponse(Customer customer) {
		PhoneNumber phone = customer.getPhone();
		return new CustomerDetailResponse(
				customer.getId(),
				customer.getName(),
				phone == null ? null : phone.formatted(),
				phone == null ? null : phone.value(),
				customer.getSocialNetworks(),
				customer.getCreatedAt(),
				customer.getUpdatedAt());
	}

}
