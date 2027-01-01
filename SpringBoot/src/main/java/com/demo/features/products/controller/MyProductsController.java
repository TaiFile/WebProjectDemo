package com.demo.features.products.controller;

import com.demo.features.products.dto.ProductListResponse;
import com.demo.features.products.service.ProductService;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/users/me/products")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
public class MyProductsController {

    private final ProductService productService;

    @GetMapping
    public ResponseEntity<ProductListResponse> list(
            Authentication auth,
            @RequestParam(defaultValue = "1") int page,
            @RequestParam(defaultValue = "10") int limit
    ) {
        return ResponseEntity.ok(productService.listByUser(auth.getName(), page, limit));
    }
}
