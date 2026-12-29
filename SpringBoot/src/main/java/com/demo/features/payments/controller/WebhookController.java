package com.demo.features.payments.controller;

import com.demo.features.payments.service.PaymentService;

import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/webhooks")
@RequiredArgsConstructor
@Tag(name = "Webhooks", description = "Endpoints de webhook para integrações")
public class WebhookController {

    private final PaymentService paymentService;

    @PostMapping("/mercadopago")
    public ResponseEntity<Void> mercadoPagoWebhook(
            @RequestBody Map<String, Object> data,
            // a assinatura cobre o id da URL, não o do corpo
            @RequestParam(name = "data.id", required = false) String dataId,
            @RequestHeader(name = "x-signature", required = false) String signature,
            @RequestHeader(name = "x-request-id", required = false) String requestId
    ) {
        // Falhas viram 5xx para o MercadoPago reenviar a notificação
        paymentService.processWebhook(data.get("type"), dataId, signature, requestId);
        return ResponseEntity.ok().build();
    }
}
