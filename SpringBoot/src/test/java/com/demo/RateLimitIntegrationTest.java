package com.demo;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class RateLimitIntegrationTest extends IntegrationTest {

    @Autowired MockMvc mvc;

    @ParameterizedTest
    @ValueSource(strings = {"/auth/login", "/auth/register"})
    void limitaTentativasPorIp(String url) throws Exception {
        for (int i = 0; i < 10; i++) {
            send(url, "203.0.113.1").andExpect(status().isBadRequest());
        }

        send(url, "203.0.113.1").andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", matchesPattern("[1-9]\\d*")))
                .andExpect(jsonPath("$.message").value("Muitas tentativas. Tente novamente em instantes."));
        send(url, "203.0.113.2").andExpect(status().isBadRequest());
    }

    private ResultActions send(String url, String ip) throws Exception {
        return mvc.perform(post(url).contentType(MediaType.APPLICATION_JSON).content("{}")
                .with(request -> {
                    request.setRemoteAddr(ip);
                    return request;
                }));
    }
}
