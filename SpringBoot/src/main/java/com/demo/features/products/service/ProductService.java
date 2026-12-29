package com.demo.features.products.service;

import com.demo.features.products.repository.ProductRepository;

import com.demo.common.exception.BusinessException;
import com.demo.common.exception.ForbiddenException;
import com.demo.common.exception.ResourceNotFoundException;
import com.demo.features.products.dto.CreateProductRequest;
import com.demo.features.products.dto.ProductListResponse;
import com.demo.features.products.dto.ProductResponse;
import com.demo.features.products.dto.ProductSort;
import com.demo.features.products.dto.UpdateProductRequest;
import com.demo.domain.User;
import com.demo.domain.Product;
import com.demo.features.users.repository.UserRepository;
import com.demo.infrastructure.security.SecurityService;
import com.demo.infrastructure.storage.StorageService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.math.BigDecimal;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProductService {

    private final ProductRepository productRepository;
    private final UserRepository userRepository;
    private final SecurityService securityService;
    private final StorageService storageService;

    @Transactional
    public ProductResponse create(String userId, CreateProductRequest request) {
        if (request.price().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Preço deve ser maior que zero");
        }

        if (request.stock() < 0) {
            throw new BusinessException("Estoque não pode ser negativo");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado"));

        Product product = Product.builder()
                .name(request.name())
                .description(request.description())
                .price(request.price())
                .stock(request.stock())
                .imageUrl(request.imageUrl())
                .createdBy(user)
                .build();

        product = productRepository.save(product);

        log.info("Product created: {} by user {}", product.getId(), userId);

        return mapToResponse(product);
    }

    public ProductListResponse list(int page, int limit, String search,
                                    BigDecimal minPrice, BigDecimal maxPrice, ProductSort sort) {
        Pageable pageable = PageRequest.of(page - 1, Math.min(limit, 100), sort.toSort());
        return toListResponse(productRepository.findAllWithFilters(search, minPrice, maxPrice, pageable));
    }

    public ProductListResponse listByUser(String userId, int page, int limit) {
        Pageable pageable = PageRequest.of(page - 1, Math.min(limit, 100), ProductSort.RECENT.toSort());
        return toListResponse(productRepository.findByCreatedByIdAndActiveTrue(userId, pageable));
    }

    private ProductListResponse toListResponse(Page<Product> productPage) {
        List<ProductResponse> products = productPage.getContent()
                .stream()
                .map(this::mapToResponse)
                .toList();

        return new ProductListResponse(
                products,
                productPage.getTotalElements(),
                productPage.getNumber() + 1,
                productPage.getSize()
        );
    }

    public ProductResponse getById(String id) {
        Product product = productRepository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado"));

        return mapToResponse(product);
    }

    @Transactional
    public ProductResponse update(String id, Authentication auth, UpdateProductRequest request) {
        Product product = productRepository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado"));

        assertCanModify(product, auth);

        if (request.price() != null && request.price().compareTo(BigDecimal.ZERO) <= 0) {
            throw new BusinessException("Preço deve ser maior que zero");
        }

        if (request.stock() != null && request.stock() < 0) {
            throw new BusinessException("Estoque não pode ser negativo");
        }

        if (request.name() != null) {
            product.setName(request.name());
        }
        if (request.description() != null) {
            product.setDescription(request.description());
        }
        if (request.price() != null) {
            product.setPrice(request.price());
        }
        if (request.stock() != null) {
            product.setStock(request.stock());
        }
        if (request.imageUrl() != null) {
            product.setImageUrl(request.imageUrl());
        }

        product = productRepository.save(product);

        log.info("Product updated: {}", product.getId());

        return mapToResponse(product);
    }

    // shortcut: guarda a foto como veio, inclusive a localização do EXIF; o front reprocessa antes de enviar.
    // Se outros clientes enviarem fotos, reprocesse aqui.
    @Transactional
    public ProductResponse updateImage(String id, Authentication auth, MultipartFile file) {
        Product product = productRepository.findByIdAndActiveTrue(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado"));

        assertCanModify(product, auth);

        try {
            ProductImage.detectType(file.getBytes())
                    .orElseThrow(() -> new BusinessException("Envie uma foto em JPEG, PNG ou WebP"));
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }

        String previousImage = product.getImagePath();
        String storedName = storageService.upload(file).storedName();
        product.setImagePath(storedName);
        product.setImageUrl("/api/products/" + id + "/image?v=" + storedName);
        product = productRepository.saveAndFlush(product);

        if (previousImage != null) {
            storageService.delete(previousImage);
        }

        log.info("Product image updated: {}", id);

        return mapToResponse(product);
    }

    public ProductImage getImage(String id) {
        String imagePath = productRepository.findByIdAndActiveTrue(id)
                .map(Product::getImagePath)
                .orElseThrow(() -> new ResourceNotFoundException("Foto não encontrada"));

        return ProductImage.of(storageService.download(imagePath));
    }

    @Transactional
    public void delete(String id, Authentication auth) {
        Product product = productRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado"));

        assertCanModify(product, auth);

        product.setActive(false);
        productRepository.save(product);

        log.info("Product deactivated: {}", id);
    }

    private void assertCanModify(Product product, Authentication auth) {
        if (!securityService.canAccessProduct(auth, product.getCreatedBy().getId())) {
            throw new ForbiddenException("Você não tem permissão para alterar este produto");
        }
    }

    private ProductResponse mapToResponse(Product product) {
        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getDescription(),
                product.getPrice(),
                product.getStock(),
                product.getImageUrl(),
                product.getCreatedBy().getId(),
                product.getCreatedAt(),
                product.getUpdatedAt()
        );
    }
}
