package com.luximel.sistema.core.product.event;

import java.util.UUID;

public record ProductDeactivated(
		UUID id,
		String code) {

}
