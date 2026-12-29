package com.demo;

import com.demo.domain.User;
import com.demo.features.users.repository.UserRepository;
import com.jayway.jsonpath.JsonPath;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Sem @Transactional: o email só é enviado depois do commit.
@ExtendWith(OutputCaptureExtension.class)
class AuthIntegrationTest extends IntegrationTest {

    private static final String EMAIL = "cadastro@example.com";

    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @MockitoBean JavaMailSender mailSender;

    @AfterEach
    void removeUser() {
        users.findByEmail(EMAIL).ifPresent(users::delete);
    }

    @Test
    void cadastroConfirmacaoELogin(CapturedOutput output) throws Exception {
        CompletableFuture<Thread> mailThread = new CompletableFuture<>();
        when(mailSender.createMimeMessage()).thenReturn(mock(MimeMessage.class));
        doAnswer(call -> mailThread.complete(Thread.currentThread())).when(mailSender).send(any(MimeMessage.class));

        send("/auth/register", "{\"name\":\"Ana\",\"email\":\"" + EMAIL + "\",\"password\":\"segredo12\"}")
                .andExpect(status().isCreated());
        assertThat(mailThread.get(5, TimeUnit.SECONDS))
                .as("o SMTP não pode bloquear a requisição").isNotSameAs(Thread.currentThread());

        User user = users.findByEmail(EMAIL).orElseThrow();
        assertThat(user.getPassword()).isNotEqualTo("segredo12");
        login("segredo12").andExpect(status().isBadRequest());

        mvc.perform(get("/auth/confirm-email").queryParam("token", user.getEmailConfirmationToken()))
                .andExpect(status().isOk());
        assertThat(output).contains("Confirming email").doesNotContain(user.getEmailConfirmationToken());
        login("errada").andExpect(status().isBadRequest());
        String token = JsonPath.read(login("segredo12").andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString(), "$.accessToken");

        mvc.perform(get("/users/me").header("Authorization", "Bearer " + token))
                .andExpect(status().isOk()).andExpect(jsonPath("$.email").value(EMAIL));
    }

    private ResultActions login(String password) throws Exception {
        return send("/auth/login", "{\"email\":\"" + EMAIL + "\",\"password\":\"" + password + "\"}");
    }

    private ResultActions send(String url, String body) throws Exception {
        return mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content(body));
    }
}
