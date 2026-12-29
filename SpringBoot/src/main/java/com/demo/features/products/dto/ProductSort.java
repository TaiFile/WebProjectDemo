package com.demo.features.products.dto;

import org.springframework.data.domain.Sort;

public enum ProductSort {
    RECENT(Sort.by("createdAt").descending()),
    PRICE_ASC(Sort.by("price").ascending()),
    PRICE_DESC(Sort.by("price").descending());

    private final Sort sort;

    ProductSort(Sort sort) {
        // sem o desempate pelo id, um produto pode se repetir ou sumir entre páginas
        this.sort = sort.and(Sort.by("id"));
    }

    public Sort toSort() {
        return sort;
    }
}
