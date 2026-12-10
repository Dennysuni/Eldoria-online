# Eldória Online

Jogo de RPG idle no navegador, baseado no SRD 5.1 de D&D (CC-BY 4.0).

- `public/index.html`: o jogo inteiro (página única). Já traz a URL e a chave PÚBLICA do Supabase.
- `public/_headers`: cabeçalhos de segurança (CSP etc.) aplicados pela Cloudflare.
- `wrangler.jsonc`: configuração do Cloudflare Workers (serve a pasta `public`).
- `supabase/migrations/`: SQL do banco (tabelas, regras de acesso, funções).

Nunca coloque neste repositório: senha do banco, `service_role` key, tokens da Cloudflare. A chave `sb_publishable_...` é pública por design.
