package com.luximel.sistema.shared.exception;

//import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

import com.luximel.sistema.shared.config.TraceIdFilter;
import com.luximel.sistema.shared.exception.DomainExceptions.ValidacionException;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

class GlobalExceptionHandlerTests {

	private MockMvc mvc;

	@BeforeEach
	void setUp() {
		mvc = MockMvcBuilders.standaloneSetup(new TestController())
				.setControllerAdvice(new GlobalExceptionHandler())
				.addFilter(new TraceIdFilter())
				.build();
	}

	@Test
	void domainExceptionReturnsItsStatusAndCode() throws Exception {
		mvc.perform(get("/test/dominio"))
				.andExpect(status().is(422))
				.andExpect(jsonPath("$.codigo").value("PAGO_SUPERA_SALDO"))
				.andExpect(jsonPath("$.mensaje").value("El monto ingresado supera el total del pedido"))
				.andExpect(jsonPath("$.campo").value("monto"))
				.andExpect(jsonPath("$.detalles").isEmpty())
				.andExpect(jsonPath("$.traceId").isNotEmpty())
				.andExpect(jsonPath("$.timestamp").isNotEmpty());
	}

	@Test
	void invalidBodyReturnsValidationDetails() throws Exception {
		mvc.perform(post("/test/validar")
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"nombre\":\"\"}"))
				.andExpect(status().is(422))
				.andExpect(jsonPath("$.codigo").value("VALIDACION_FALLIDA"))
				.andExpect(jsonPath("$.detalles[0].campo").value("nombre"));
	}

	@Test
	void unexpectedErrorHidesInternalDetails() throws Exception {
		mvc.perform(get("/test/inesperado"))
				.andExpect(status().is(500))
				.andExpect(jsonPath("$.codigo").value("ERROR_INTERNO"))
				.andExpect(jsonPath("$.mensaje").value("Ocurrió un error inesperado. Intentalo de nuevo más tarde"))
				.andExpect(jsonPath("$.traceId").isNotEmpty());
	}

	@Test
	void responseIncludesTraceIdHeader() throws Exception {
		mvc.perform(get("/test/dominio"))
				.andExpect(header().exists(TraceIdFilter.HEADER));
	}

	@RestController
	static class TestController {

		@GetMapping("/test/dominio")
		void dominio() {
			throw new ValidacionException(ErrorCode.PAGO_SUPERA_SALDO).campo("monto");
		}

		@PostMapping("/test/validar")
		void validar(@Valid @RequestBody CuerpoPrueba cuerpo) {
		}

		@GetMapping("/test/inesperado")
		void inesperado() {
			throw new IllegalStateException("detalle interno que no debe salir");
		}

	}

	record CuerpoPrueba(@NotBlank String nombre) {
	}

}
