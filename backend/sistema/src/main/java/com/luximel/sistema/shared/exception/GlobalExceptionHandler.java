package com.luximel.sistema.shared.exception;

import java.time.OffsetDateTime;
import java.util.List;

import org.slf4j.MDC;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import com.luximel.sistema.shared.config.TraceIdFilter;
import com.luximel.sistema.shared.exception.DomainExceptions.DominioException;

import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

	@ExceptionHandler(DominioException.class)
	public ResponseEntity<ApiError> handleDominio(DominioException ex) {
		log.info("Error de dominio {}: {}", ex.getCodigo(), ex.getMessage());
		return respuesta(ex.getHttpStatus(), ex.getCodigo(), ex.getMessage(), ex.getCampo(), List.of());
	}

	@ExceptionHandler(MethodArgumentNotValidException.class)
	public ResponseEntity<ApiError> handleValidacion(MethodArgumentNotValidException ex) {
		List<ApiErrorDetail> detalles = ex.getBindingResult().getFieldErrors().stream()
				.map(this::detalle)
				.toList();
		log.info("Validación fallida: {} campos con error", detalles.size());
		return respuesta(422, ErrorCode.VALIDACION_FALLIDA, null, null, detalles);
	}

	@ExceptionHandler(ConstraintViolationException.class)
	public ResponseEntity<ApiError> handleConstraint(ConstraintViolationException ex) {
		List<ApiErrorDetail> detalles = ex.getConstraintViolations().stream()
				.map(this::detalle)
				.toList();
		return respuesta(422, ErrorCode.VALIDACION_FALLIDA, null, null, detalles);
	}

	@ExceptionHandler(MethodArgumentTypeMismatchException.class)
	public ResponseEntity<ApiError> handleParametroInvalido(MethodArgumentTypeMismatchException ex) {
		log.info("Parámetro con tipo inválido: {}", ex.getName());
		return respuesta(422, ErrorCode.VALIDACION_FALLIDA, null, ex.getName(), List.of());
	}

	@ExceptionHandler(HttpMessageNotReadableException.class)
	public ResponseEntity<ApiError> handleCuerpoInvalido(HttpMessageNotReadableException ex) {
		log.info("Cuerpo de la petición no legible: {}", ex.getMostSpecificCause().getMessage());
		return respuesta(422, ErrorCode.VALIDACION_FALLIDA, null, null, List.of());
	}

	@ExceptionHandler(Exception.class)
	public ResponseEntity<ApiError> handleInesperado(Exception ex) {
		log.error("Error no controlado", ex);
		return respuesta(500, ErrorCode.ERROR_INTERNO, null, null, List.of());
	}

	private ApiErrorDetail detalle(FieldError error) {
		return ApiErrorDetail.builder()
				.campo(error.getField())
				.mensaje(error.getDefaultMessage())
				.build();
	}

	private ApiErrorDetail detalle(ConstraintViolation<?> violacion) {
		return ApiErrorDetail.builder()
				.campo(violacion.getPropertyPath().toString())
				.mensaje(violacion.getMessage())
				.build();
	}

	private ResponseEntity<ApiError> respuesta(int status, ErrorCode codigo, String mensaje, String campo,
			List<ApiErrorDetail> detalles) {
		ApiError body = ApiError.builder()
				.codigo(codigo.name())
				.mensaje(mensaje != null ? mensaje : codigo.getMensaje())
				.campo(campo)
				.detalles(detalles)
				.traceId(MDC.get(TraceIdFilter.MDC_KEY))
				.timestamp(OffsetDateTime.now())
				.build();
		return ResponseEntity.status(status).body(body);
	}

}
