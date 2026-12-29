package com.demo.infrastructure.payments;

import com.mercadopago.client.preference.PreferenceClient;
import com.mercadopago.client.preference.PreferenceRequest;
import com.mercadopago.resources.preference.Preference;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.ArgumentCaptor;
import org.springframework.security.authentication.BadCredentialsException;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockConstruction;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MercadoPagoServiceTest {

    @Test
    void urlsIncluemOContextPathDaApi() throws Exception {
        try (var clients = mockConstruction(PreferenceClient.class, (client, context) ->
                when(client.create(any(PreferenceRequest.class))).thenReturn(mock(Preference.class)))) {
            new MercadoPagoService("token", "https://api.example.com", "")
                    .createPreference("Curso", null, 1, BigDecimal.TEN, "ref", null);

            ArgumentCaptor<PreferenceRequest> request = ArgumentCaptor.forClass(PreferenceRequest.class);
            verify(clients.constructed().get(0)).create(request.capture());
            assertThat(request.getValue().getNotificationUrl())
                    .isEqualTo("https://api.example.com/api/webhooks/mercadopago");
            assertThat(request.getValue().getBackUrls().getSuccess())
                    .isEqualTo("https://api.example.com/api/payments/success");
        }
    }

    // HMAC-SHA256 de "id:123;request-id:req-1;ts:1704908010;" com a chave "segredo"
    private static final String SIGNATURE = "ts=1704908010,v1="
            + "7e5d5162adafbe95a12ad09d245a87e2056f0d06d188c9fbadbfa9dffb661814";

    @Test
    void aceitaWebhookComAssinaturaValida() {
        withSecret("segredo").validateWebhookSignature(SIGNATURE, "req-1", "123");
    }

    @ParameterizedTest
    @CsvSource({"999,segredo", ",segredo", "123,outro", "123,''"})
    void recusaIdTrocadoOuAusenteESegredoErradoOuVazio(String dataId, String secret) {
        assertThatThrownBy(() -> withSecret(secret).validateWebhookSignature(SIGNATURE, "req-1", dataId))
                .isInstanceOf(BadCredentialsException.class);
    }

    @Test
    void recusaWebhookSemAssinatura() {
        assertThatThrownBy(() -> withSecret("segredo").validateWebhookSignature(null, "req-1", "123"))
                .isInstanceOf(BadCredentialsException.class);
    }

    private static MercadoPagoService withSecret(String secret) {
        return new MercadoPagoService("", "https://api.example.com", secret);
    }
}
