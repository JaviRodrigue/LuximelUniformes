package com.luximel.sistema.core.product.event;

import java.util.UUID;

public record ProductActivated(
		UUID id,
		String code) {

}
