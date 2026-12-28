package com.luximel.sistema.shared.exception;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

import com.luximel.sistema.shared.exception.DomainExceptions.ConflictoException;
import com.luximel.sistema.shared.exception.DomainExceptions.CuentaBloqueadaException;
import com.luximel.sistema.shared.exception.DomainExceptions.ValidacionException;

class DomainExceptionsTests {

	@Test
	void formatsMessageWithArguments() {
		var ex = new ConflictoException(ErrorCode.PEDIDO_CERRADO, "1042");

		assertThat(ex.getMessage()).isEqualTo("El pedido 1042 está cerrado y no se puede modificar");
		assertThat(ex.getCodigo()).isEqualTo(ErrorCode.PEDIDO_CERRADO);
		assertThat(ex.getHttpStatus()).isEqualTo(409);
	}

	@Test
	void keepsFieldWhenProvided() {
		var ex = new ValidacionException(ErrorCode.PAGO_SUPERA_SALDO).campo("monto");

		assertThat(ex.getCampo()).isEqualTo("monto");
		assertThat(ex.getMessage()).isEqualTo("El monto ingresado supera el total del pedido");
		assertThat(ex.getHttpStatus()).isEqualTo(422);
	}

	@Test
	void lockedAccountUsesLockedStatus() {
		var ex = new CuentaBloqueadaException(ErrorCode.CUENTA_BLOQUEADA, 15);

		assertThat(ex.getHttpStatus()).isEqualTo(423);
		assertThat(ex.getMessage()).contains("15 minutos");
	}

}
