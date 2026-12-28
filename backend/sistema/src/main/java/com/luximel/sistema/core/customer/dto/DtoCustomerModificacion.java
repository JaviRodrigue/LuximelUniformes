package com.luximel.sistema.core.customer.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record DtoCustomerModificacion(
		@NotBlank @Size(min = 2, max = 120) String nombre,
		String telefono,
		@Size(max = 200) String redesSociales) {

}
