package com.demo.common.exception;

import org.junit.jupiter.api.Test;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler handler = new GlobalExceptionHandler();

    @Test
    void arquivoGrandeDemaisRetorna413() {
        assertThat(handler.handleGeneric(new MaxUploadSizeExceededException(1)).getStatusCode().value()).isEqualTo(413);
    }

    @Test
    void erroInesperadoNaoVazaDetalhes() {
        var response = handler.handleGeneric(new RuntimeException("senha do banco"));
        assertThat(response.getStatusCode().value()).isEqualTo(500);
        assertThat(response.getBody().getMessage()).isEqualTo("Erro interno do servidor");
    }
}
