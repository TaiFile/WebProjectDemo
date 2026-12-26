-- Alinha o schema às entidades JPA. Parte destas mudanças pode já existir em bancos
-- alterados pelo antigo "ddl-auto: update", por isso cada passo aceita os dois casos.

ALTER TABLE files ADD COLUMN IF NOT EXISTS storage_path VARCHAR(255);

ALTER TABLE addresses
    ALTER COLUMN latitude TYPE DOUBLE PRECISION,
    ALTER COLUMN longitude TYPE DOUBLE PRECISION;

ALTER TABLE products ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE payments
    ADD COLUMN IF NOT EXISTS external_reference VARCHAR(255),
    ADD COLUMN IF NOT EXISTS payment_id VARCHAR(255),
    ADD COLUMN IF NOT EXISTS amount DECIMAL(10, 2);

-- deleted_at e total_amount só existem em bancos criados pela V1 (não pelo Hibernate)
DO $$
BEGIN
    -- sem isto, produtos já excluídos voltariam a aparecer
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = current_schema() AND table_name = 'products' AND column_name = 'deleted_at') THEN
        UPDATE products SET active = FALSE WHERE deleted_at IS NOT NULL;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = current_schema() AND table_name = 'payments' AND column_name = 'total_amount') THEN
        UPDATE payments SET amount = total_amount WHERE amount IS NULL;
    END IF;

    -- o Hibernate cria esta restrição com nome próprio, então a busca é pela coluna
    IF NOT EXISTS (SELECT 1 FROM pg_index i
                   JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = i.indkey[0]
                   WHERE i.indrelid = 'payments'::regclass AND i.indisunique
                     AND i.indnatts = 1 AND a.attname = 'preference_id') THEN
        ALTER TABLE payments ADD CONSTRAINT uk_payments_preference_id UNIQUE (preference_id);
    END IF;
END $$;

ALTER TABLE payments ALTER COLUMN amount SET NOT NULL;
