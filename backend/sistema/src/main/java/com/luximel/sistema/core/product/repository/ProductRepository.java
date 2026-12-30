package com.luximel.sistema.core.product.repository;

import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.luximel.sistema.core.product.model.Product;

public interface ProductRepository extends JpaRepository<Product, UUID> {

	boolean existsByCode(String code);

	boolean existsByCodeAndIdNot(String code, UUID id);

	@Query(value = """
			SELECT * FROM product p
			WHERE (unaccent(p.code) ILIKE unaccent(CAST(:text AS text))
			    OR unaccent(p.name) ILIKE unaccent(CAST(:text AS text)))
			  AND (CAST(:category AS text) IS NULL OR p.category = CAST(:category AS text))
			  AND (CAST(:active AS boolean) IS NULL OR p.active = CAST(:active AS boolean))
			ORDER BY p.name, p.code
			""", countQuery = """
			SELECT count(*) FROM product p
			WHERE (unaccent(p.code) ILIKE unaccent(CAST(:text AS text))
			    OR unaccent(p.name) ILIKE unaccent(CAST(:text AS text)))
			  AND (CAST(:category AS text) IS NULL OR p.category = CAST(:category AS text))
			  AND (CAST(:active AS boolean) IS NULL OR p.active = CAST(:active AS boolean))
			""", nativeQuery = true)
	Page<Product> search(
			@Param("text") String text,
			@Param("category") String category,
			@Param("active") Boolean active,
			Pageable pageable);

}
