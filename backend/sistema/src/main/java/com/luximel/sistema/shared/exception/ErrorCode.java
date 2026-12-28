package com.luximel.sistema.shared.exception;

import lombok.Getter;

@Getter
public enum ErrorCode {

	VALIDACION_FALLIDA("Hay errores en los datos enviados"),
	NO_AUTENTICADO("Debés iniciar sesión para continuar"),
	ACCESO_DENEGADO("No tenés permiso para realizar esta acción"),
	ERROR_INTERNO("Ocurrió un error inesperado. Intentalo de nuevo más tarde"),

	CREDENCIALES_INVALIDAS("El email o la contraseña no son correctos"),
	CUENTA_BLOQUEADA("La cuenta está bloqueada temporalmente por intentos fallidos. Intentá de nuevo en {0} minutos"),
	USUARIO_INACTIVO("El usuario está desactivado"),
	ULTIMO_ADMINISTRADOR("No se puede desactivar ni cambiar el rol del último administrador activo"),
	EMAIL_DUPLICADO("Ya existe un usuario con ese email"),

	PRODUCTO_NO_ENCONTRADO("No existe el producto {0}"),
	CODIGO_DUPLICADO("Ya existe un producto con el código {0}"),
	TALLE_DUPLICADO("El talle {0} está repetido en el producto"),
	PRECIO_TARJETA_INVALIDO("El precio con tarjeta no puede ser menor al precio en efectivo"),
	PRODUCTO_INACTIVO("El producto {0} está desactivado y no se puede vender"),
	VARIANTE_NO_ENCONTRADA("No existe el talle {0} para el producto {1}"),
	AJUSTE_SIN_MOTIVO("El ajuste de stock necesita un motivo de al menos 5 caracteres"),

	PEDIDO_NO_ENCONTRADO("No existe el pedido {0}"),
	NUMERO_PEDIDO_DUPLICADO("Ya existe el pedido {0}"),
	PEDIDO_CERRADO("El pedido {0} está cerrado y no se puede modificar"),
	TRANSICION_ESTADO_INVALIDA("No se puede pasar el pedido de {0} a {1}"),
	PEDIDO_SIN_ITEMS("El pedido necesita al menos un producto para avanzar"),
	INDICACION_INCOMPLETA("Cada indicación necesita nombre del alumno, color de sala y nombre a bordar"),

	PAGO_NO_ENCONTRADO("No existe el pago indicado en este pedido"),
	PAGO_SUPERA_SALDO("El monto ingresado supera el total del pedido"),
	PAGO_EN_PEDIDO_CERRADO("No se pueden registrar pagos en un pedido cancelado"),
	PAGO_FACTURADO_NO_ELIMINABLE("El pago está facturado en ARCA. Primero hay que desmarcarlo"),
	PAGO_YA_FACTURADO("El pago ya está marcado como facturado en ARCA"),
	PAGO_NO_FACTURADO("El pago no está marcado como facturado en ARCA"),

	CLIENTE_NO_ENCONTRADO("No existe el cliente indicado"),
	CLIENTE_DUPLICADO("Ya existe un cliente con el teléfono {0}"),
	CONFIRMACION_ELIMINAR_INVALIDA("Para eliminar el cliente, escribí la palabra eliminar"),
	TELEFONO_INVALIDO("El teléfono no es un número argentino válido"),

	UMBRAL_FUERA_DE_RANGO("El umbral de stock crítico debe estar entre 1 y 50"),
	CUIT_INVALIDO("El CUIT no es válido"),
	PLANTILLA_VARIABLE_DESCONOCIDA("La plantilla usa la variable {0}, que no está permitida"),
	PLANTILLA_NO_ENCONTRADA("No existe la plantilla {0}"),

	FIRMA_WEBHOOK_INVALIDA("La firma del mensaje no es válida"),
	MENSAJE_NO_SOPORTADO("Por ahora solo se aceptan mensajes de texto"),
	PREGUNTA_DEMASIADO_LARGA("La pregunta es demasiado larga. Intentá con una más corta"),
	LLM_NO_DISPONIBLE("El asistente no está disponible en este momento"),
	WHATSAPP_ENVIO_FALLIDO("No se pudo enviar el mensaje por WhatsApp");

	private final String mensaje;

	ErrorCode(String mensaje) {
		this.mensaje = mensaje;
	}

}
