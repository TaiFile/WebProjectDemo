-- Nome da foto enviada, no storage. Nulo para produtos sem foto ou com image_url externa.
ALTER TABLE products ADD COLUMN image_path VARCHAR(255);
