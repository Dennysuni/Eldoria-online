# Eldória Online

Jogo de RPG idle no navegador, baseado no SRD 5.1 de D&D (CC-BY 4.0).

- `public/index.html`: o site (história, monstros, Esferas, rank, guildas). `public/regras.html`: as regras.
- `public/jogar.html`: o jogo inteiro, em /jogar. Já traz a URL e a chave PÚBLICA do Supabase.
- `public/img/`: arte do jogo e do site.
- `public/_headers`: cabeçalhos de segurança (CSP etc.) aplicados pela Cloudflare.
- `wrangler.jsonc`: configuração do Cloudflare Workers (serve a pasta `public`).
- `supabase/migrations/`: SQL do banco (tabelas, regras de acesso, funções).

Nunca coloque neste repositório: senha do banco, `service_role` key, tokens da Cloudflare. A chave `sb_publishable_...` é pública por design.


## Licença

© 2026 Eldória Online. Todos os direitos reservados — veja o arquivo `LICENSE`. Regras derivadas do SRD 5.1 (CC-BY 4.0, Wizards of the Coast).
