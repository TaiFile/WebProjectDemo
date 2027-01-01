package com.demo.features.products.repository;

import com.demo.domain.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProductRepository extends JpaRepository<Product, String> {

    @Query("SELECT p FROM Product p WHERE p.active = true AND " +
           "(:search IS NULL OR LOWER(p.name) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%')) " +
           "OR LOWER(p.description) LIKE LOWER(CONCAT('%', CAST(:search AS string), '%'))) " +
           "AND p.price >= COALESCE(:minPrice, p.price) " +
           "AND p.price <= COALESCE(:maxPrice, p.price)")
    Page<Product> findAllWithFilters(@Param("search") String search, @Param("minPrice") BigDecimal minPrice,
                                     @Param("maxPrice") BigDecimal maxPrice, Pageable pageable);

    Page<Product> findByCreatedByIdAndActiveTrue(String userId, Pageable pageable);

    List<Product> findAllByActiveTrue();

    Optional<Product> findByIdAndActiveTrue(String id);
}
