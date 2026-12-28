package com.luximel.sistema.shared.exception;

import java.time.OffsetDateTime;
import java.util.List;

import lombok.Builder;
import lombok.Value;

@Value
@Builder
public class ApiError {

	String codigo;
	String mensaje;
	String campo;
	List<ApiErrorDetail> detalles;
	String traceId;
	OffsetDateTime timestamp;

}
