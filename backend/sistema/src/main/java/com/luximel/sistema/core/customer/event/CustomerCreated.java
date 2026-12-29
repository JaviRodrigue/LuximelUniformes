package com.luximel.sistema.core.customer.event;

import java.util.UUID;

public record CustomerCreated(UUID id, String nombre, String telefono) {

}
