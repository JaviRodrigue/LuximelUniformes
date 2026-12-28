package com.luximel.sistema.core.customer.mapper;

import org.springframework.stereotype.Component;

import com.luximel.sistema.core.customer.dto.DtoCustomerDetalle;
import com.luximel.sistema.core.customer.model.Customer;
import com.luximel.sistema.shared.util.PhoneNumber;

@Component
public class CustomerMapper {

	public DtoCustomerDetalle toResponse(Customer customer) {
		PhoneNumber phone = customer.getPhone();
		return new DtoCustomerDetalle(
				customer.getId(),
				customer.getName(),
				phone == null ? null : phone.formatted(),
				phone == null ? null : phone.value(),
				customer.getSocialNetworks(),
				customer.getCreatedAt(),
				customer.getUpdatedAt());
	}

}
