-- total_amount e files.url são NOT NULL na V1, mas as entidades não as preenchem,
-- então todo INSERT falhava. Só existem em bancos criados pela V1 (não pelo Hibernate).
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = current_schema() AND table_name = 'payments' AND column_name = 'total_amount') THEN
        ALTER TABLE payments ALTER COLUMN total_amount DROP NOT NULL;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.columns
               WHERE table_schema = current_schema() AND table_name = 'files' AND column_name = 'url') THEN
        ALTER TABLE files ALTER COLUMN url DROP NOT NULL;
    END IF;
END $$;

-- description é opcional na API
ALTER TABLE payments ALTER COLUMN description DROP NOT NULL;
