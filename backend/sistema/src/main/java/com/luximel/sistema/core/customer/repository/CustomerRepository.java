package com.luximel.sistema.core.customer.repository;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.luximel.sistema.core.customer.model.Customer;
import com.luximel.sistema.shared.util.PhoneNumber;

public interface CustomerRepository extends JpaRepository<Customer, UUID> {

	boolean existsByPhone(PhoneNumber phone);

	boolean existsByPhoneAndIdNot(PhoneNumber phone, UUID id);

	@Query(value = """
			SELECT * FROM customer c
			WHERE unaccent(c.name) ILIKE unaccent(CAST(:nombre AS text))
			   OR (CAST(:telefono AS text) IS NOT NULL AND c.phone LIKE CAST(:telefono AS text))
			ORDER BY c.name
			""",
			countQuery = """
			SELECT count(*) FROM customer c
			WHERE unaccent(c.name) ILIKE unaccent(CAST(:nombre AS text))
			   OR (CAST(:telefono AS text) IS NOT NULL AND c.phone LIKE CAST(:telefono AS text))
			""",
			nativeQuery = true)
	Page<Customer> search(@Param("nombre") String nombre, @Param("telefono") String telefono, Pageable pageable);

}
