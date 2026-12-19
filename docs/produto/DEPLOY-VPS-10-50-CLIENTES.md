# Deploy Jurema — estrutura para 10 a 50 clientes (19/12/2026)

## Correção de desenho importante
Não é uma aplicação e um banco por cliente. Isso multiplica custo e manutenção por 50.
O desenho certo é **multi-tenant**: uma aplicação só, um banco só, cada cliente isolado por `tenant_id` em todas as tabelas e por token de API. WhatsApp também é um só: o número da marca, uma sessão OpenWA atendendo todos os donos, identificados pelo telefone.

## Peças na VPS (Docker Compose)
1. **Caddy** — HTTPS automático, porta de entrada única.
2. **App Jurema** (API + telas) — multi-tenant, fila do dia, cobrança, conciliação.
3. **PostgreSQL** — carteiras, devedores, parcelas, logs de acesso. Um banco, isolamento por tenant.
4. **Assistente** — serviço pequeno: recebe webhook do OpenWA, roteia comando, chama IA barata só pra linguagem natural, responde.
5. **OpenWA** — 1 sessão (número da marca), engine whatsapp-web.js.
6. **Worker/agendador** — relatório diário, lembretes, backup, limpeza de conversas.
7. **Redis (opcional)** — fila de envio com ritmo humano; no começo dá pra fazer no próprio Postgres.

## Conversas: retenção curta, como o Fabio pensou
- Guardar texto da conversa por **30 a 90 dias** (configurável), só pra contexto do assistente e auditoria.
- Depois disso, apaga do banco quente; o dono pode **exportar** quando quiser e recebe **backup automático** da carteira (não da conversa) em nuvem/e-mail.
- Mídia de documento não mora na conversa: vai pro armazenamento criptografado do cadastro.
- Isso mantém o banco leve e reduz exposição LGPD: dado que não existe não vaza.

## Dimensionamento
| Peça | RAM típica |
|---|---|
| OpenWA (1 sessão whatsapp-web.js) | 300–500 MB |
| App + assistente + worker | 500 MB – 1 GB |
| PostgreSQL | 300–600 MB |
| Caddy + sistema | 300 MB |
| **Total** | **~1,5–2,5 GB** |

- **10 clientes:** VPS 2 vCPU / 4 GB sobra. É a classe do CPX22 (2 vCPU, 4 GB, 80 GB) — €16,99/mês em Helsinki na tabela de dez/2026.
- **50 clientes:** mesma VPS aguenta em texto/baixo volume; o gargalo não é CPU, é o número único do WhatsApp e o ritmo de envio. Subir pra 4 vCPU / 8 GB (CPX32, €30,49/mês Helsinki) só por folga e backup local.
- Disco: documentos criptografados são o maior volume; 80 GB atende dezenas de clientes, com arquivo frio fora da VPS.

## Fora da VPS (obrigatório)
- **Backup diário** do Postgres + documentos pra armazenamento externo (S3-compatível), retenção 30 dias, restauração testada.
- **Monitoramento**: sessão WhatsApp caiu, disco, backup falhou → alerta no Telegram do Fabio.
- **Domínio + HTTPS** desde o dia 1; painel admin e OpenWA só na tailnet, nunca públicos.

## Custo por cliente (infra)
VPS €17–30/mês ÷ 10–50 clientes = **menos de R$ 10/cliente/mês** no pior caso, caindo pra ~R$ 2–3 com 50. Infra não é o problema do negócio; aquisição e suporte são.

## Quando esse desenho quebra
- Acima de ~200 donos ativos no mesmo número: fila de envio e risco do número pedem segundo número ou API oficial.
- Cliente grande exigindo instância isolada: aí sim, instância dedicada como upsell high-ticket, não como padrão.
