package com.luximel.sistema.core.customer.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public record DtoCustomerDetalle(
		UUID id,
		String nombre,
		String telefono,
		String telefonoE164,
		String redesSociales,
		OffsetDateTime creadoEn,
		OffsetDateTime actualizadoEn) {

}
