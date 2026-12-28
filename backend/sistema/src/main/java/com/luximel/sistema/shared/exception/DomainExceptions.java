package com.luximel.sistema.shared.exception;

import java.text.MessageFormat;

import lombok.Getter;

public final class DomainExceptions {

	private DomainExceptions() {
	}

	@Getter
	public abstract static class DominioException extends RuntimeException {

		private final ErrorCode codigo;
		private final int httpStatus;
		private String campo;

		protected DominioException(ErrorCode codigo, int httpStatus, Object... argumentos) {
			super(MessageFormat.format(codigo.getMensaje(), argumentos));
			this.codigo = codigo;
			this.httpStatus = httpStatus;
		}

		public DominioException campo(String campo) {
			this.campo = campo;
			return this;
		}

	}

	public static class ValidacionException extends DominioException {

		public ValidacionException(ErrorCode codigo, Object... argumentos) {
			super(codigo, 422, argumentos);
		}

	}

	public static class RecursoNoEncontradoException extends DominioException {

		public RecursoNoEncontradoException(ErrorCode codigo, Object... argumentos) {
			super(codigo, 404, argumentos);
		}

	}

	public static class ConflictoException extends DominioException {

		public ConflictoException(ErrorCode codigo, Object... argumentos) {
			super(codigo, 409, argumentos);
		}

	}

	public static class AccesoDenegadoException extends DominioException {

		public AccesoDenegadoException(ErrorCode codigo, Object... argumentos) {
			super(codigo, 403, argumentos);
		}

	}

	public static class NoAutenticadoException extends DominioException {

		public NoAutenticadoException(ErrorCode codigo, Object... argumentos) {
			super(codigo, 401, argumentos);
		}

	}

	public static class CuentaBloqueadaException extends DominioException {

		public CuentaBloqueadaException(ErrorCode codigo, Object... argumentos) {
			super(codigo, 423, argumentos);
		}

	}

	public static class IntegracionException extends DominioException {

		public IntegracionException(ErrorCode codigo, Object... argumentos) {
			super(codigo, 502, argumentos);
		}

	}

}
