package com.demo.infrastructure.payments;

import com.mercadopago.client.preference.PreferenceClient;
import com.mercadopago.client.preference.PreferenceRequest;
import com.mercadopago.resources.preference.Preference;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;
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
            new MercadoPagoService("token", "https://api.example.com")
                    .createPreference("Curso", null, 1, BigDecimal.TEN, "ref", null);

            ArgumentCaptor<PreferenceRequest> request = ArgumentCaptor.forClass(PreferenceRequest.class);
            verify(clients.constructed().get(0)).create(request.capture());
            assertThat(request.getValue().getNotificationUrl())
                    .isEqualTo("https://api.example.com/api/webhooks/mercadopago");
            assertThat(request.getValue().getBackUrls().getSuccess())
                    .isEqualTo("https://api.example.com/api/payments/success");
        }
    }
}
