package com.demo;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;

import static org.assertj.core.api.Assertions.assertThat;

class MigrationIntegrationTest extends IntegrationTest {

    @Autowired JdbcTemplate jdbc;

    @Test
    void v2AceitaBancoCriadoPeloHibernate() {
        // Sem histórico do Flyway e sem total_amount/url, como nos bancos anteriores à V1
        jdbc.execute("CREATE SCHEMA legado");
        jdbc.execute("CREATE TABLE legado.payments (id VARCHAR(36), description VARCHAR(255) NOT NULL)");
        jdbc.execute("CREATE TABLE legado.files (id VARCHAR(36))");

        migrate("legado", "2");

        jdbc.update("INSERT INTO legado.payments (id) VALUES ('1')");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM legado.payments", Integer.class)).isEqualTo(1);
    }

    @Test
    void v3PreservaDadosDeBancoCriadoPelaV1() {
        migrate("com_dados", "2");
        insertLegacyRows("com_dados");

        migrate("com_dados", "latest");

        assertMigrated("com_dados");
    }

    @Test
    void v3AceitaBancoJaAlteradoPeloDdlAutoUpdate() {
        migrate("alterado", "2");
        jdbc.execute("ALTER TABLE alterado.files ADD COLUMN storage_path VARCHAR(255)");
        jdbc.execute("ALTER TABLE alterado.payments ADD COLUMN external_reference VARCHAR(255), "
                + "ADD COLUMN payment_id VARCHAR(255), "
                + "ADD CONSTRAINT nome_do_hibernate UNIQUE (preference_id)");
        // active e amount ficam de fora: o Hibernate não consegue criá-las NOT NULL em tabela com linhas
        insertLegacyRows("alterado");

        migrate("alterado", "latest");

        assertMigrated("alterado");
    }

    private void migrate(String schema, String target) {
        Flyway.configure()
                .dataSource(POSTGRES.getJdbcUrl(), POSTGRES.getUsername(), POSTGRES.getPassword())
                .schemas(schema).baselineOnMigrate(true).target(target).load().migrate();
    }

    private void insertLegacyRows(String schema) {
        jdbc.update("INSERT INTO " + schema + ".users (id, name, email, password) VALUES ('u', 'Ana', 'a@a.com', 'x')");
        jdbc.update("INSERT INTO " + schema + ".products (id, name, price, created_by_id, deleted_at) "
                + "VALUES ('ativo', 'A', 1, 'u', NULL), ('excluido', 'B', 1, 'u', now())");
        jdbc.update("INSERT INTO " + schema + ".addresses (id, street, number, neighborhood, city, state, zip_code, "
                + "latitude, longitude, user_id) VALUES ('e', 'R', '1', 'B', 'C', 'SP', '1', -23.5505199, -46.6333094, 'u')");
        jdbc.update("INSERT INTO " + schema + ".payments (id, title, quantity, unit_price, total_amount, user_id) "
                + "VALUES ('p', 'T', 2, 10.25, 20.50, 'u')");
    }

    private void assertMigrated(String schema) {
        assertThat(jdbc.queryForList("SELECT id FROM " + schema + ".products WHERE active", String.class))
                .containsExactly("ativo");
        assertThat(jdbc.queryForObject("SELECT latitude FROM " + schema + ".addresses", Double.class))
                .isEqualTo(-23.5505199);
        assertThat(jdbc.queryForObject("SELECT amount FROM " + schema + ".payments", BigDecimal.class))
                .isEqualByComparingTo("20.50");
        assertThat(jdbc.queryForObject("SELECT count(*) FROM pg_constraint WHERE contype = 'u' "
                + "AND conrelid = '" + schema + ".payments'::regclass", Integer.class)).isEqualTo(1);
    }
}
