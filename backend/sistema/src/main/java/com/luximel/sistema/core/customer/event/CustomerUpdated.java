package com.luximel.sistema.core.customer.event;

import java.util.UUID;

public record CustomerUpdated(
		UUID id,
		String nombreAnterior,
		String nombreNuevo,
		String telefonoAnterior,
		String telefonoNuevo) {

}
