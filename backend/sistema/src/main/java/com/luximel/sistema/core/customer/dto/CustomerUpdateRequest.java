package com.luximel.sistema.core.customer.dto;

public record CustomerUpdateRequest(
		String name,
		String phone,
		String socialNetworks) {

}
