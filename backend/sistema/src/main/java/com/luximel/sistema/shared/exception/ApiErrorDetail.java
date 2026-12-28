package com.luximel.sistema.shared.exception;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class ApiErrorDetail {

	String campo;
	String mensaje;

}
