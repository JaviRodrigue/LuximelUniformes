package com.luximel.sistema.core.customer.dto;

public record CustomerCreateRequest(
		String name,
		String phone,
		String socialNetworks) {

}
