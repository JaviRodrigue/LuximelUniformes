package com.luximel.sistema.shared.util;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

import com.google.i18n.phonenumbers.NumberParseException;
import com.google.i18n.phonenumbers.PhoneNumberUtil;
import com.google.i18n.phonenumbers.PhoneNumberUtil.PhoneNumberFormat;
import com.luximel.sistema.shared.exception.DomainExceptions.ValidacionException;
import com.luximel.sistema.shared.exception.ErrorCode;

public final class PhoneNumber {

	private static final PhoneNumberUtil PHONE_UTIL = PhoneNumberUtil.getInstance();
	private static final String REGION = "AR";

	private final String e164;

	private PhoneNumber(String e164) {
		this.e164 = e164;
	}

	public static PhoneNumber parse(String raw) {
		if (raw != null) {
			for (String candidate : candidates(raw)) {
				try {
					var number = PHONE_UTIL.parse(candidate, REGION);
					if (PHONE_UTIL.isValidNumber(number)) {
						return new PhoneNumber(PHONE_UTIL.format(number, PhoneNumberFormat.E164));
					}
				} catch (NumberParseException ignored) {
					// probar la siguiente interpretación
				}
			}
		}
		throw new ValidacionException(ErrorCode.TELEFONO_INVALIDO).campo("telefono");
	}

	public String value() {
		return e164;
	}

	public String formatted() {
		try {
			return PHONE_UTIL.format(PHONE_UTIL.parse(e164, REGION), PhoneNumberFormat.INTERNATIONAL);
		} catch (NumberParseException ex) {
			throw new IllegalStateException("Número almacenado inválido: " + e164, ex);
		}
	}

	private static List<String> candidates(String raw) {
		String digits = raw.replaceAll("[^0-9]", "");
		List<String> candidates = new ArrayList<>();
		if (digits.startsWith("54")) {
			candidates.add("+" + digits);
			candidates.add("+549" + digits.substring(2));
		}
		String local = digits.replaceFirst("^0", "");
		for (int areaLength = 2; areaLength <= 4 && areaLength < local.length(); areaLength++) {
			String area = local.substring(0, areaLength);
			String subscriber = local.substring(areaLength);
			if (subscriber.startsWith("15")) {
				subscriber = subscriber.substring(2);
			}
			candidates.add("+549" + area + subscriber);
		}
		candidates.add("+54" + local);
		return candidates;
	}

	@Override
	public boolean equals(Object o) {
		return o instanceof PhoneNumber other && Objects.equals(e164, other.e164);
	}

	@Override
	public int hashCode() {
		return Objects.hashCode(e164);
	}

	@Override
	public String toString() {
		return e164;
	}

}
