package com.demo;

import com.demo.domain.User;
import com.demo.features.users.repository.UserRepository;
import com.demo.infrastructure.geolocation.GoogleMapsService;
import com.demo.infrastructure.geolocation.GoogleMapsService.GeocodingResult;
import com.demo.infrastructure.payments.MercadoPagoService;
import com.demo.infrastructure.payments.MercadoPagoService.PaymentResult;
import com.demo.infrastructure.payments.MercadoPagoService.PreferenceResult;
import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Transactional
class ApiRegressionIntegrationTest extends IntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired EntityManager entityManager;
    @MockitoBean MercadoPagoService mercadoPago;
    @MockitoBean GoogleMapsService googleMaps;

    private String owner;
    private String other;

    @BeforeEach
    void setUp() {
        owner = newUser("dono@example.com");
        other = newUser("outro@example.com");
    }

    // --- Pagamentos ---

    @Test
    void criaPagamentoSemDescricaoEDevolveOsDadosReais() throws Exception {
        String id = createPayment();
        flush(); // as restrições do banco só são verificadas aqui

        mvc.perform(get("/payments/" + id).with(as(owner)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Curso"))
                .andExpect(jsonPath("$.quantity").value(2))
                .andExpect(jsonPath("$.unitPrice").value(5))
                .andExpect(jsonPath("$.totalAmount").value(10))
                .andExpect(jsonPath("$.initPoint").value("http://init"))
                .andExpect(jsonPath("$.sandboxInitPoint").value("http://sandbox"));
        mvc.perform(get("/payments/" + id).with(as(other))).andExpect(status().isNotFound());
    }

    @ParameterizedTest
    @CsvSource({
            "approved,APPROVED", "rejected,REJECTED", "cancelled,CANCELLED", "refunded,REFUNDED",
            "in_mediation,IN_MEDIATION", "charged_back,CHARGED_BACK"
    })
    void webhookConverteStatus(String mpStatus, String expected) throws Exception {
        String id = createPayment();
        when(mercadoPago.getPayment("123")).thenReturn(new PaymentResult("123", mpStatus, id, "credit_card"));

        webhook().andExpect(status().isOk());

        mvc.perform(get("/payments/" + id).with(as(owner)))
                .andExpect(jsonPath("$.status").value(expected))
                .andExpect(jsonPath("$.externalId").value("123"))
                .andExpect(jsonPath("$.paymentType").value("credit_card"));
    }

    @Test
    void webhookFalhaQuandoMercadoPagoEstaForaDoAr() throws Exception {
        when(mercadoPago.getPayment("123")).thenThrow(new RuntimeException("fora do ar"));
        webhook().andExpect(status().isInternalServerError());
    }

    @Test
    void webhookComAssinaturaInvalidaNaoConsultaPagamento() throws Exception {
        doThrow(new BadCredentialsException("Assinatura inválida"))
                .when(mercadoPago).validateWebhookSignature("ts=1,v1=a", "req-1", "123");

        mvc.perform(json(post("/webhooks/mercadopago?data.id=123"), "{\"type\":\"payment\"}")
                        .header("x-signature", "ts=1,v1=a").header("x-request-id", "req-1"))
                .andExpect(status().isUnauthorized());
        verify(mercadoPago, never()).getPayment(any());
    }

    @Test
    void webhookIgnoraPagamentoSemReferencia() throws Exception {
        when(mercadoPago.getPayment("123")).thenReturn(new PaymentResult("123", "approved", null, "pix"));
        webhook().andExpect(status().isOk());
    }

    @ParameterizedTest
    @ValueSource(strings = {"success", "failure", "pending"})
    void paginasDeRetornoSaoPublicasEEscapamHtml(String page) throws Exception {
        String script = "<script>alert(1)</script>";
        mvc.perform(get("/payments/" + page).param("status", script).param("payment_id", script)
                        .param("payment_type", script).param("external_reference", script))
                .andExpect(status().isOk())
                .andExpect(content().encoding("UTF-8"))
                .andExpect(content().string(containsString("Você")))
                .andExpect(content().string(not(containsString("%%"))))
                .andExpect(content().string(not(containsString("<script>"))));
    }

    // --- Produtos ---

    @Test
    void somenteDonoOuAdminAlteraProduto() throws Exception {
        String url = "/products/" + createProduct();

        mvc.perform(json(patch(url), "{\"price\":1}").with(as(other))).andExpect(status().isForbidden());
        mvc.perform(delete(url).with(as(other))).andExpect(status().isForbidden());
        mvc.perform(json(patch(url), "{\"price\":2}").with(as(owner))).andExpect(status().isOk());
        mvc.perform(json(patch(url), "{\"price\":3}").with(admin())).andExpect(status().isOk());
        mvc.perform(get(url)).andExpect(jsonPath("$.price").value(3));
        mvc.perform(delete(url).with(as(owner))).andExpect(status().isNoContent());
        mvc.perform(get(url)).andExpect(status().isNotFound());
    }

    @Test
    void limitaTamanhoDaPagina() throws Exception {
        mvc.perform(get("/products").param("limit", "1000000"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.limit").value(100));
    }

    // --- Arquivos ---

    @Test
    void uploadEDownloadComAcento() throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "relatório.txt", "text/plain", "oi".getBytes());
        String body = mvc.perform(multipart("/files/upload").file(file).with(as(owner)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        flush();
        String url = "/files/" + JsonPath.read(body, "$.file.id");

        mvc.perform(get(url + "/download").with(as(owner)))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", containsString("filename*=UTF-8''relat%C3%B3rio.txt")))
                .andExpect(content().string("oi"));
        mvc.perform(get(url + "/download").with(as(other))).andExpect(status().isNotFound());
        mvc.perform(delete(url).with(as(owner))).andExpect(status().isNoContent());
    }

    // --- Usuários ---

    @Test
    void naoExpoeOutroUsuario() throws Exception {
        mvc.perform(get("/users/" + owner).with(as(other))).andExpect(status().isForbidden());
        mvc.perform(get("/users/" + owner).with(as(owner))).andExpect(status().isOk());
        mvc.perform(get("/users/" + owner).with(admin())).andExpect(status().isOk());
    }

    // --- Endereços ---

    @Test
    void enderecoDevolveRotuloEGeocodificacao() throws Exception {
        when(googleMaps.geocode(anyString())).thenReturn(new GeocodingResult(-23.5, -46.6, "place", "Rua A, 1"));
        mvc.perform(json(post("/addresses"), """
                        {"street":"Rua A","number":"1","neighborhood":"Centro","city":"São Paulo",
                         "state":"SP","zipCode":"01001000","label":"Casa"}""").with(as(owner)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.label").value("Casa"))
                .andExpect(jsonPath("$.placeId").value("place"))
                .andExpect(jsonPath("$.formattedAddress").value("Rua A, 1"));
    }

    // --- Erros e documentação ---

    @Test
    void errosDoClienteNaoViram500() throws Exception {
        mvc.perform(json(post("/auth/login"), "{")).andExpect(status().isBadRequest());
        mvc.perform(get("/products").param("page", "abc")).andExpect(status().isBadRequest());
        mvc.perform(get("/auth/confirm-email")).andExpect(status().isBadRequest());
        mvc.perform(get("/nada").with(as(owner))).andExpect(status().isNotFound());
        mvc.perform(put("/users/me").with(as(owner))).andExpect(status().isMethodNotAllowed());
    }

    @ParameterizedTest
    @CsvSource({
            "/addresses/x,Endereço não encontrado", "/files/x,Arquivo não encontrado",
            "/payments/x,Pagamento não encontrado", "/products/x,Produto não encontrado"
    })
    void mensagensDeErroComAcentosCorretos(String url, String message) throws Exception {
        mvc.perform(get(url).with(as(owner)))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.message").value(message));
    }

    @Test
    void documentacaoOpenApiEPublica() throws Exception {
        mvc.perform(get("/api-docs")).andExpect(status().isOk());
        mvc.perform(get("/swagger-ui/index.html")).andExpect(status().isOk());
    }

    @ParameterizedTest
    @ValueSource(strings = {"/users/me", "/addresses", "/files", "/payments/user/history"})
    void rotasPrivadasExigemToken(String url) throws Exception {
        mvc.perform(get(url)).andExpect(status().isUnauthorized());
    }

    private String newUser(String email) {
        return users.save(User.builder().name("Ana").email(email).password("x").build()).getId();
    }

    private String createPayment() throws Exception {
        when(mercadoPago.createPreference(any(), any(), anyInt(), any(), any(), any()))
                .thenReturn(new PreferenceResult("pref", "http://init", "http://sandbox"));
        String body = mvc.perform(json(post("/payments/create-preference"),
                        "{\"title\":\"Curso\",\"quantity\":2,\"unitPrice\":5}").with(as(owner)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.payment.id");
    }

    private String createProduct() throws Exception {
        String body = mvc.perform(json(post("/products"), "{\"name\":\"Cafe\",\"price\":10,\"stock\":1}").with(as(owner)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.id");
    }

    private ResultActions webhook() throws Exception {
        return mvc.perform(json(post("/webhooks/mercadopago?data.id=123"), "{\"type\":\"payment\",\"data\":{\"id\":\"999\"}}"));
    }

    private void flush() {
        entityManager.flush();
        entityManager.clear();
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body);
    }

    private static RequestPostProcessor as(String userId) {
        return jwt().jwt(token -> token.subject(userId));
    }

    private static RequestPostProcessor admin() {
        return jwt().jwt(token -> token.subject("admin")).authorities(new SimpleGrantedAuthority("ROLE_ADMIN"));
    }
}
