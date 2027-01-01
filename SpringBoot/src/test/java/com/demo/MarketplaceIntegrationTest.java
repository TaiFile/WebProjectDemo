package com.demo;

import com.demo.domain.Product;
import com.demo.domain.User;
import com.demo.features.products.repository.ProductRepository;
import com.demo.features.users.repository.UserRepository;
import com.demo.infrastructure.payments.MercadoPagoService;
import com.demo.infrastructure.payments.MercadoPagoService.PreferenceResult;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.nio.file.Path;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.jwt;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Transactional
class MarketplaceIntegrationTest extends IntegrationTest {

    private static final byte[] PNG = {(byte) 0x89, 'P', 'N', 'G', '\r', '\n', 0x1A, '\n', 1, 2, 3, 4};

    @TempDir static Path uploads;

    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired ProductRepository products;
    @MockitoBean MercadoPagoService mercadoPago;

    private User seller;
    private User buyer;

    @DynamicPropertySource
    static void uploadPath(DynamicPropertyRegistry registry) {
        registry.add("app.storage.local.upload-path", uploads::toString);
    }

    @BeforeEach
    void setUp() {
        seller = users.save(User.builder().name("Ana").email("vende@example.com").password("x").build());
        buyer = users.save(User.builder().name("Bia").email("compra@example.com").password("x").build());
    }

    @Test
    void filtraPorPrecoEOrdena() throws Exception {
        product("Caro", 90);
        product("Barato", 10);
        product("Medio", 50);

        mvc.perform(get("/products").param("sort", "PRICE_ASC"))
                .andExpect(jsonPath("$.products[*].name", contains("Barato", "Medio", "Caro")));
        mvc.perform(get("/products").param("sort", "PRICE_DESC").param("maxPrice", "50"))
                .andExpect(jsonPath("$.products[*].name", contains("Medio", "Barato")));
        mvc.perform(get("/products").param("minPrice", "50").param("search", "car"))
                .andExpect(jsonPath("$.total").value(1));
        mvc.perform(get("/products").param("sort", "senha")).andExpect(status().isBadRequest());
    }

    @Test
    void listaSoOsProdutosAtivosDoUsuario() throws Exception {
        product("Meu", 10);
        Product removed = product("Removido", 10);
        removed.setActive(false);
        products.save(Product.builder().name("Alheio").price(BigDecimal.TEN).stock(1).createdBy(buyer).build());

        mvc.perform(get("/users/me/products").with(as(seller)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.products[*].name", contains("Meu")));
        mvc.perform(get("/users/me/products")).andExpect(status().isUnauthorized());
    }

    @Test
    void fotoDoProdutoEPublicaETrocadaSoPeloDono() throws Exception {
        String id = product("Camisa", 10).getId();

        sendImage(id, PNG, buyer).andExpect(status().isForbidden());
        String body = sendImage(id, PNG, seller).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertThat((String) JsonPath.read(body, "$.imageUrl")).startsWith("/api/products/" + id + "/image?v=");
        mvc.perform(get("/products/" + id + "/image"))
                .andExpect(status().isOk()).andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(content().bytes(PNG));

        String previousImage = products.findById(id).orElseThrow().getImagePath();
        sendImage(id, PNG, seller).andExpect(status().isOk());
        assertThat(uploads.resolve(previousImage)).doesNotExist();
    }

    @ParameterizedTest
    @ValueSource(strings = {"foto.png/x", "../../foto.png", "foto./../../x", "foto"})
    void nomeDoArquivoNaoDecideOndeAFotoFica(String filename) throws Exception {
        String id = product("Camisa", 10).getId();

        mvc.perform(multipart(HttpMethod.PUT, "/products/" + id + "/image")
                        .file(new MockMultipartFile("file", filename, "image/png", PNG)).with(as(seller)))
                .andExpect(status().isOk());
        String storedName = products.findById(id).orElseThrow().getImagePath();
        assertThat(uploads.resolve(storedName)).isRegularFile().hasParentRaw(uploads);
    }

    @Test
    void recusaArquivoQueNaoEFoto() throws Exception {
        String id = product("Camisa", 10).getId();

        sendImage(id, "<script>alert(1)</script>".getBytes(), seller).andExpect(status().isBadRequest());
        sendImage(id, new byte[0], seller).andExpect(status().isBadRequest());
        mvc.perform(get("/products/" + id + "/image")).andExpect(status().isNotFound());
    }

    @Test
    void checkoutUsaOPrecoDoBanco() throws Exception {
        String id = product("Camisa", 25).getId();
        when(mercadoPago.createPreference(any(), any(), anyInt(), any(), any(), any()))
                .thenReturn(new PreferenceResult("pref", "http://init", "http://sandbox"));

        checkout("{\"productId\":\"" + id + "\",\"quantity\":2,\"unitPrice\":1}", buyer)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.initPoint").value("http://init"))
                .andExpect(jsonPath("$.payment.title").value("Camisa"))
                .andExpect(jsonPath("$.payment.totalAmount").value(50));
        verify(mercadoPago).createPreference(eq("Camisa"), any(), eq(2),
                eq(products.findById(id).orElseThrow().getPrice()), any(), any());
    }

    @ParameterizedTest
    @CsvSource({"3,compra,400", "0,compra,400", "1,vende,400"})
    void checkoutRecusaCompraInvalida(int quantity, String who, int expected) throws Exception {
        String id = product("Camisa", 25).getId();

        checkout("{\"productId\":\"" + id + "\",\"quantity\":" + quantity + "}", who.equals("vende") ? seller : buyer)
                .andExpect(status().is(expected));
        verify(mercadoPago, never()).createPreference(any(), any(), anyInt(), any(), any(), any());
    }

    @Test
    void checkoutExigeTokenEProdutoExistente() throws Exception {
        checkout("{\"productId\":\"x\",\"quantity\":1}", buyer).andExpect(status().isNotFound());
        mvc.perform(post("/payments/checkout")).andExpect(status().isUnauthorized());
    }

    private Product product(String name, int price) {
        return products.save(Product.builder().name(name).price(BigDecimal.valueOf(price)).stock(2)
                .createdBy(seller).build());
    }

    private ResultActions sendImage(String id, byte[] content, User user) throws Exception {
        return mvc.perform(multipart(HttpMethod.PUT, "/products/" + id + "/image")
                .file(new MockMultipartFile("file", "foto.png", "image/png", content)).with(as(user)));
    }

    private ResultActions checkout(String body, User user) throws Exception {
        return mvc.perform(post("/payments/checkout").contentType(MediaType.APPLICATION_JSON).content(body).with(as(user)));
    }

    private static RequestPostProcessor as(User user) {
        return jwt().jwt(token -> token.subject(user.getId()));
    }
}
