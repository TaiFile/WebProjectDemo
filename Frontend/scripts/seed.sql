-- Dados de demonstração, só para o banco local. Pode rodar de novo: não duplica nem altera o que já existe.
-- As duas contas usam a senha demo1234.
CREATE EXTENSION IF NOT EXISTS pgcrypto;

INSERT INTO users (id, name, email, password, role, email_confirmed) VALUES
  ('demo-loja', 'Loja Vetor', 'loja@demo.local', crypt('demo1234', gen_salt('bf', 10)), 'USER', true),
  ('demo-cliente', 'Cliente Demo', 'cliente@demo.local', crypt('demo1234', gen_salt('bf', 10)), 'USER', true)
ON CONFLICT DO NOTHING;

INSERT INTO products (id, name, description, price, stock, image_url, created_by_id, active, created_at) VALUES
  ('demo-celular', 'Vetor Um', 'Titânio por fora. Fôlego por dentro. Tela de 6,3 polegadas, duas câmeras de 48 MP e bateria para o dia inteiro.', 5499, 12, '/produtos/celular.svg', 'demo-loja', true, now() - interval '1 minute'),
  ('demo-notebook', 'Lâmina 14', 'Fino no perfil. Forte no trabalho. Tela de 14 polegadas, 16 GB de memória, 512 GB de armazenamento e até 18 horas longe da tomada.', 9299, 8, '/produtos/notebook.svg', 'demo-loja', true, now() - interval '2 minutes'),
  ('demo-relogio', 'Vetor Pulso', 'Seu ritmo, no pulso. Mede batimentos, sono e treinos. Resiste à água até 50 metros.', 2199, 20, '/produtos/relogio.svg', 'demo-loja', true, now() - interval '3 minutes'),
  ('demo-tablet', 'Folha 11', 'Rabisque a próxima ideia. Tela de 11 polegadas e caneta que responde à pressão. A caneta vem na caixa.', 4799, 9, '/produtos/tablet.svg', 'demo-loja', true, now() - interval '4 minutes'),
  ('demo-fone', 'Aura Max', 'O mundo em volume baixo. Cancelamento de ruído, 40 horas de bateria e almofadas removíveis.', 1899, 15, '/produtos/fone.svg', 'demo-loja', true, now() - interval '5 minutes'),
  ('demo-sem-fio', 'Aura Mini', 'Cabem no bolso. Enchem o ouvido. Seis horas por carga e mais 24 no estojo.', 999, 30, '/produtos/fones-sem-fio.svg', 'demo-loja', true, now() - interval '6 minutes'),
  ('demo-monitor', 'Janela 27', 'Espaço para pensar grande. Painel 5K de 27 polegadas, com câmera e uma única conexão USB-C.', 7499, 5, '/produtos/monitor.svg', 'demo-loja', true, now() - interval '7 minutes'),
  ('demo-som', 'Eco', 'Som que ocupa a sala. Áudio em 360 graus, controle por toque e pareamento de duas caixas em estéreo.', 1299, 0, '/produtos/caixa-de-som.svg', 'demo-loja', true, now() - interval '8 minutes')
ON CONFLICT DO NOTHING;
