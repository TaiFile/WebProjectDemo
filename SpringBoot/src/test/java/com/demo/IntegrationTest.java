package com.demo;

import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;

import java.nio.file.Files;
import java.nio.file.Path;
import java.security.Key;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.util.Base64;

@SpringBootTest
@AutoConfigureMockMvc
public abstract class IntegrationTest {

    // Um único container para toda a suíte; o Testcontainers o remove quando a JVM termina.
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    static {
        POSTGRES.start();
    }

    // As chaves reais ficam fora do git, então os testes geram um par temporário.
    @DynamicPropertySource
    static void jwtKeys(DynamicPropertyRegistry registry) throws Exception {
        KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
        generator.initialize(2048);
        KeyPair keys = generator.generateKeyPair();
        String publicKey = writePem("PUBLIC KEY", keys.getPublic());
        String privateKey = writePem("PRIVATE KEY", keys.getPrivate());
        registry.add("app.jwt.public-key", () -> publicKey);
        registry.add("app.jwt.private-key", () -> privateKey);
    }

    private static String writePem(String type, Key key) throws Exception {
        Path file = Files.createTempFile("jwt-test", ".pem");
        file.toFile().deleteOnExit();
        String body = Base64.getMimeEncoder(64, "\n".getBytes()).encodeToString(key.getEncoded());
        Files.writeString(file, "-----BEGIN " + type + "-----\n" + body + "\n-----END " + type + "-----\n");
        return file.toUri().toString();
    }
}
