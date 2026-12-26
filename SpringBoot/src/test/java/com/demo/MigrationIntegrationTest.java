package com.demo;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.assertj.core.api.Assertions.assertThat;

class MigrationIntegrationTest extends IntegrationTest {

    @Autowired JdbcTemplate jdbc;

    @Test
    void v2AceitaBancoCriadoPeloHibernate() {
        // Sem histórico do Flyway e sem total_amount/url, como nos bancos anteriores à V1
        jdbc.execute("CREATE SCHEMA legado");
        jdbc.execute("CREATE TABLE legado.payments (id VARCHAR(36), description VARCHAR(255) NOT NULL)");
        jdbc.execute("CREATE TABLE legado.files (id VARCHAR(36))");

        Flyway.configure()
                .dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .schemas("legado").baselineOnMigrate(true).load().migrate();

        jdbc.update("INSERT INTO legado.payments (id) VALUES ('1')");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM legado.payments", Integer.class)).isEqualTo(1);
    }
}
