package com.luximel.sistema.core.customer.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record CustomerDetailResponse(
		UUID id,
		String name,
		String phone,
		String phoneE164,
		String socialNetworks,
		OffsetDateTime createdAt,
		OffsetDateTime updatedAt) {

}
