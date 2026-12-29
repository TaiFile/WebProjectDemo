package com.demo.features.payments.service;

import com.demo.features.payments.repository.PaymentRepository;

import com.demo.common.exception.BusinessException;
import com.demo.common.exception.ResourceNotFoundException;
import com.demo.features.payments.dto.CheckoutRequest;
import com.demo.features.payments.dto.CreatePreferenceRequest;
import com.demo.features.payments.dto.PaymentResponse;
import com.demo.features.payments.dto.PreferenceResponse;
import com.demo.domain.User;
import com.demo.domain.Payment;
import com.demo.domain.Product;
import com.demo.features.products.repository.ProductRepository;
import com.demo.features.users.repository.UserRepository;
import com.demo.infrastructure.payments.MercadoPagoService;
import com.demo.infrastructure.payments.MercadoPagoService.PreferenceResult;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentService {

    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final ProductRepository productRepository;
    private final MercadoPagoService mercadoPagoService;

    // shortcut: confere o estoque, mas não o reserva nem o baixa; para isso, o pagamento precisa guardar o produto.
    @Transactional
    public PreferenceResponse checkout(String userId, CheckoutRequest request) {
        Product product = productRepository.findByIdAndActiveTrue(request.productId())
                .orElseThrow(() -> new ResourceNotFoundException("Produto não encontrado"));

        if (product.getCreatedBy().getId().equals(userId)) {
            throw new BusinessException("Você não pode comprar o próprio produto");
        }

        if (product.getStock() < request.quantity()) {
            throw new BusinessException("Estoque insuficiente");
        }

        return createPreference(userId, new CreatePreferenceRequest(
                product.getName(), null, request.quantity(), product.getPrice(), null, null));
    }

    @Transactional
    public PreferenceResponse createPreference(String userId, CreatePreferenceRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Usuário não encontrado"));

        BigDecimal totalAmount = request.unitPrice().multiply(BigDecimal.valueOf(request.quantity()));

        Payment payment = Payment.builder()
                .title(request.title())
                .description(request.description())
                .quantity(request.quantity())
                .unitPrice(request.unitPrice())
                .amount(totalAmount)
                .status(Payment.PaymentStatus.PENDING)
                .user(user)
                .build();

        payment = paymentRepository.save(payment);

        PreferenceResult preferenceResult = mercadoPagoService.createPreference(
                request.title(),
                request.description(),
                request.quantity(),
                request.unitPrice(),
                payment.getId(),
                request.payerEmail()
        );

        payment.setPreferenceId(preferenceResult.id());
        payment.setInitPoint(preferenceResult.initPoint());
        payment.setSandboxInitPoint(preferenceResult.sandboxInitPoint());
        payment = paymentRepository.save(payment);

        log.info("Preference created: {} for user {}", preferenceResult.id(), userId);

        return new PreferenceResponse(
                preferenceResult.id(),
                preferenceResult.initPoint(),
                preferenceResult.sandboxInitPoint(),
                mapToResponse(payment)
        );
    }

    public List<PaymentResponse> getUserHistory(String userId) {
        return paymentRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    public PaymentResponse getById(String id, String userId) {
        Payment payment = paymentRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Pagamento não encontrado"));

        return mapToResponse(payment);
    }

    @Transactional
    public void processWebhook(Object type, String paymentId, String signature, String requestId) {
        mercadoPagoService.validateWebhookSignature(signature, requestId, paymentId);
        log.info("MercadoPago webhook received: {} {}", type, paymentId);

        if ("payment".equals(type)) {
            if (paymentId.contains("-")) {
                log.info("Mock payment ID detected: {}", paymentId);
                return;
            }

            var mpPayment = mercadoPagoService.getPayment(paymentId);
            if (mpPayment.externalReference() == null) {
                log.warn("Payment {} has no external reference", paymentId);
                return;
            }

            Payment.PaymentStatus status = mapMercadoPagoStatus(mpPayment.status());

            paymentRepository.findById(mpPayment.externalReference())
                    .ifPresent(payment -> {
                        payment.setExternalId(paymentId);
                        payment.setStatus(status);
                        payment.setPaymentType(mpPayment.paymentType());
                        paymentRepository.save(payment);

                        log.info("Payment updated via webhook: {} - Status: {}", payment.getId(), status);
                    });
        }
    }

    private Payment.PaymentStatus mapMercadoPagoStatus(String mpStatus) {
        return switch (mpStatus) {
            case "approved" -> Payment.PaymentStatus.APPROVED;
            case "rejected" -> Payment.PaymentStatus.REJECTED;
            case "cancelled" -> Payment.PaymentStatus.CANCELLED;
            case "in_process", "pending" -> Payment.PaymentStatus.IN_PROCESS;
            case "in_mediation" -> Payment.PaymentStatus.IN_MEDIATION;
            case "charged_back" -> Payment.PaymentStatus.CHARGED_BACK;
            case "refunded" -> Payment.PaymentStatus.REFUNDED;
            default -> Payment.PaymentStatus.PENDING;
        };
    }

    private PaymentResponse mapToResponse(Payment payment) {
        return new PaymentResponse(
                payment.getId(),
                payment.getExternalId(),
                payment.getPreferenceId(),
                payment.getTitle(),
                payment.getDescription(),
                payment.getQuantity(),
                payment.getUnitPrice(),
                payment.getAmount(),
                payment.getStatus(),
                payment.getPaymentType(),
                payment.getInitPoint(),
                payment.getSandboxInitPoint(),
                payment.getUser().getId(),
                payment.getCreatedAt(),
                payment.getUpdatedAt()
        );
    }
}
