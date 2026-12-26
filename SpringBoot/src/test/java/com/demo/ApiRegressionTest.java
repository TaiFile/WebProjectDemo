package com.demo;

import com.demo.domain.User;
import com.demo.features.users.repository.UserRepository;
import com.demo.infrastructure.mail.MailService;
import com.demo.infrastructure.payments.MercadoPagoService;
import com.demo.infrastructure.payments.MercadoPagoService.PaymentResult;
import com.demo.infrastructure.payments.MercadoPagoService.PreferenceResult;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.nio.file.Files;
import java.nio.file.Path;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.util.Base64;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class ApiRegressionTest {

    @Container
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @MockitoBean MercadoPagoService mercadoPago;
    @MockitoBean MailService mail;

    String owner;
    String other;

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) throws Exception {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        KeyPair keys = generator.generateKeyPair();
        Path dir = Files.createTempDirectory("api-test");
        Path pub = writePem(dir.resolve("public.pem"), "PUBLIC KEY", keys.getPublic().getEncoded());
        Path priv = writePem(dir.resolve("private.pem"), "PRIVATE KEY", keys.getPrivate().getEncoded());
        registry.add("app.jwt.public-key", () -> "file:" + pub);
        registry.add("app.jwt.private-key", () -> "file:" + priv);
        registry.add("app.storage.type", () -> "local");
        registry.add("app.storage.local.upload-path", () -> dir.resolve("uploads").toString());
    }

    static Path writePem(Path path, String type, byte[] der) throws Exception {
        String body = Base64.getMimeEncoder(64, "\n".getBytes()).encodeToString(der);
        return Files.writeString(path, "-----BEGIN " + type + "-----\n" + body + "\n-----END " + type + "-----\n");
    }

    @BeforeEach
    void createUsers() {
        owner = newUser();
        other = newUser();
    }

    String newUser() {
        return users.save(User.builder().name("Ana").password("x").email(UUID.randomUUID() + "@x.com").build()).getId();
    }

    RequestPostProcessor as(String userId) {
        return jwt().jwt(token -> token.subject(userId));
    }

    @Test
    void webhookPublicoAtualizaPagamento() throws Exception {
        when(mercadoPago.createPreference(any(), any(), anyInt(), any(), any(), any()))
                .thenReturn(new PreferenceResult("pref-" + owner, "http://init", "http://sandbox"));

        String body = mvc.perform(post("/payments/create-preference").with(as(owner))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Curso\",\"quantity\":2,\"unitPrice\":5}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.payment.quantity").value(2))
                .andExpect(jsonPath("$.payment.unitPrice").value(5))
                .andExpect(jsonPath("$.payment.totalAmount").value(10))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(body, "$.payment.id");

        when(mercadoPago.getPayment("123")).thenReturn(new PaymentResult("123", "charged_back", id, "credit_card"));
        String webhook = "{\"type\":\"payment\",\"data\":{\"id\":\"123\"}}";
        mvc.perform(post("/webhooks/mercadopago").contentType(MediaType.APPLICATION_JSON).content(webhook))
                .andExpect(status().isOk());
        mvc.perform(get("/payments/" + id).with(as(owner)))
                .andExpect(jsonPath("$.status").value("CHARGED_BACK"))
                .andExpect(jsonPath("$.externalId").value("123"));

        when(mercadoPago.getPayment("123")).thenThrow(new RuntimeException("fora do ar"));
        mvc.perform(post("/webhooks/mercadopago").contentType(MediaType.APPLICATION_JSON).content(webhook))
                .andExpect(status().isInternalServerError());
    }

    @Test
    void somenteDonoAlteraProduto() throws Exception {
        String body = mvc.perform(post("/products").with(as(owner)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Cafe\",\"price\":10,\"stock\":1}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        String url = "/products/" + JsonPath.read(body, "$.id");

        mvc.perform(patch(url).with(as(other)).contentType(MediaType.APPLICATION_JSON).content("{\"price\":1}"))
                .andExpect(status().isForbidden());
        mvc.perform(delete(url).with(as(other))).andExpect(status().isForbidden());
        mvc.perform(get("/products")).andExpect(status().isOk());
        mvc.perform(delete(url).with(as(owner))).andExpect(status().isNoContent());
    }

    @Test
    void uploadEDownloadComAcento() throws Exception {
        String body = mvc.perform(multipart("/files/upload")
                        .file(new MockMultipartFile("file", "relatório.txt", "text/plain", "oi".getBytes())).with(as(owner)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();

        mvc.perform(get("/files/" + JsonPath.read(body, "$.file.id") + "/download").with(as(owner)))
                .andExpect(status().isOk()).andExpect(content().string("oi"));
    }

    @Test
    void naoExpoeOutroUsuario() throws Exception {
        mvc.perform(get("/users/" + owner).with(as(other))).andExpect(status().isForbidden());
        mvc.perform(get("/users/" + owner).with(as(owner))).andExpect(status().isOk());
    }

    @Test
    void errosDoClienteNaoViram500() throws Exception {
        mvc.perform(post("/auth/login").contentType(MediaType.APPLICATION_JSON).content("{"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/nada").with(as(owner))).andExpect(status().isNotFound());
    }

    @Test
    void paginaDeSucessoEscapaHtml() throws Exception {
        mvc.perform(get("/payments/success").param("status", "<script>alert(1)</script>"))
                .andExpect(status().isOk()).andExpect(content().string(not(containsString("<script>"))))
                .andExpect(content().string(containsString("Você")));
    }

    @Test
    void documentacaoOpenApiPublica() throws Exception {
        mvc.perform(get("/api-docs")).andExpect(status().isOk());
        mvc.perform(get("/swagger-ui/index.html")).andExpect(status().isOk());
    }
}
