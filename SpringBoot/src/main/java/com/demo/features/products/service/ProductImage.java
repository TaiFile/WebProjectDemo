package com.demo.features.products.service;

import org.springframework.http.MediaType;

import java.nio.charset.StandardCharsets;
import java.util.Optional;

public record ProductImage(byte[] content, MediaType type) {

    static ProductImage of(byte[] content) {
        return new ProductImage(content, detectType(content).orElse(MediaType.APPLICATION_OCTET_STREAM));
    }

    // O Content-Type do cliente não é confiável: um HTML disfarçado de foto rodaria no navegador.
    static Optional<MediaType> detectType(byte[] content) {
        String header = new String(content, 0, Math.min(content.length, 12), StandardCharsets.ISO_8859_1);
        if (header.startsWith("\u00FF\u00D8\u00FF")) {
            return Optional.of(MediaType.IMAGE_JPEG);
        }
        if (header.startsWith("\u0089PNG\r\n")) {
            return Optional.of(MediaType.IMAGE_PNG);
        }
        if (header.startsWith("RIFF") && header.endsWith("WEBP")) {
            return Optional.of(MediaType.parseMediaType("image/webp"));
        }
        return Optional.empty();
    }
}
