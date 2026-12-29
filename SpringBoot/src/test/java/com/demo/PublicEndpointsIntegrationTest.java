package com.demo;

import com.demo.domain.Payment;
import com.demo.domain.Product;
import com.demo.domain.User;
import com.demo.features.payments.repository.PaymentRepository;
import com.demo.features.products.repository.ProductRepository;
import com.demo.features.users.repository.UserRepository;
import com.demo.infrastructure.payments.MercadoPagoService;
import com.demo.infrastructure.payments.MercadoPagoService.PaymentResult;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Transactional
class PublicEndpointsIntegrationTest extends IntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired ProductRepository products;
    @Autowired PaymentRepository payments;
    @MockitoBean MercadoPagoService mercadoPago;

    private User user;

    @BeforeEach
    void setUp() {
        user = users.save(User.builder().name("Ana").email("ana@example.com").password("x")
                .role("USER").emailConfirmed(true).build());
    }

    @Test
    void listaProdutosComESemBusca() throws Exception {
        saveProduct("Teclado");
        saveProduct("Mouse");

        mvc.perform(get("/products"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2));
        mvc.perform(get("/products").param("search", "TECL"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.products[0].name").value("Teclado"));
    }

    @Test
    void webhookSemTokenAtualizaPagamento() throws Exception {
        Payment payment = payments.save(Payment.builder().title("Pedido").quantity(1)
                .unitPrice(BigDecimal.TEN).amount(BigDecimal.TEN)
                .status(Payment.PaymentStatus.PENDING).user(user).build());
        when(mercadoPago.getPayment("123"))
                .thenReturn(new PaymentResult("123", "approved", payment.getId(), "credit_card"));

        mvc.perform(post("/webhooks/mercadopago?data.id=123").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"payment\",\"data\":{\"id\":\"123\"}}"))
                .andExpect(status().isOk());

        assertThat(payments.findById(payment.getId()).orElseThrow().getStatus())
                .isEqualTo(Payment.PaymentStatus.APPROVED);
    }

    private void saveProduct(String name) {
        products.save(Product.builder().name(name).price(BigDecimal.TEN).stock(1).createdBy(user).build());
    }
}
