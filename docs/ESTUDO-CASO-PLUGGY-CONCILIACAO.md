# Estudo de caso — Pluggy para conciliar a operação financeira com a operação bancária

Data: 16/12/2026
Status: estudo registrado a pedido do Fabio em 16/12/2026 para o projeto
Prazo Certo — nada contratado, nada integrado, nenhum dado real usado.
A seção 7 mantém, só como comparação, a conta equivalente no MyFin.

## 1. Problema

Hoje, na Fase 0, o Prazo Certo gera a cobrança no WhatsApp com Pix copia-e-cola
de valor exato e `txid` derivado de contrato/parcela (`PC{contrato}P{parcela}`),
mas a baixa continua manual: a loja confere o extrato do banco e marca a parcela
como paga na mão.

Conciliar é fechar esse ciclo:

- **Operação financeira** (dentro do sistema): parcelas a receber, vencidas,
  parciais e saldos restantes por cliente/contrato.
- **Operação bancária** (fora do sistema): créditos que caíram na conta da loja
  (Pix, transferência, depósito), com data, valor e, quando disponível, pagador.

Objetivo: cada crédito bancário vira uma baixa sugerida (ou automática, nos casos
inequívocos) da parcela certa, com trilha de auditoria — e o que não casar cai
numa fila de revisão, nunca some.

## 2. O que a Pluggy entrega (verificado na fonte em 16/12/2026)

- Produto **Dados**: conecta contas reais dos clientes via Open Finance + acesso
  direto, lê contas, transações e investimentos. Mínimo de **R$ 2.500,00/mês**
  com até 500 conexões ativas; excedente por requisição.
- Produto **Pagamentos**: cobra e movimenta via Pix (inclui Pix Automático).
  Mínimo de **R$ 500,00/mês**. São produtos separados, cada um com seu mínimo.
- Sandbox gratuito sem prazo; trial de produção de 15 dias sem cartão.
- Transações: até 12 meses de histórico, páginas de 500, campos `date`,
  `description`, `amount`, `type` (CREDIT/DEBIT), `status` (PENDING/POSTED),
  `operationType` (inclui `PIX`) e `paymentData` (pagador/recebedor,
  `referenceNumber`, `receiverReferenceId`, método, motivo) **quando disponível**.
- Sincronização por webhooks `transactions/created`, `transactions/updated` e
  `transactions/deleted`; o `id` da transação se mantém entre sincronizações.

Fontes: https://www.pluggy.ai/precos · https://www.pluggy.ai/casos-de-uso/sistemas-de-gestao ·
https://docs.pluggy.ai/pt/docs/products/transactions

### Ressalva crítica para o desenho

`paymentData` (nome/documento do pagador, identificador do Pix) é descrito pela
própria documentação como disponível para conectores diretos e "quando
disponível" — **não é garantido em toda instituição via Open Finance**. Ou seja:
o `txid` que a Fase 0 já embute no Pix copia-e-cola pode **não voltar** no
extrato lido pela Pluggy. O motor de conciliação não pode depender só do txid;
precisa casar por valor + data + pagador, com revisão humana nos casos ambíguos.

## 3. Conta de viabilidade no tamanho atual do Prazo Certo

Preço atual: implantação fundadora R$ 697,00 + **R$ 99,00/loja/mês**;
add-on WhatsApp conectado +R$ 49,00/mês. Piloto: 5 lojas.

| Cenário | Receita mensal | Custo Pluggy Dados | Leitura |
|---|---|---|---|
| Piloto, 5 lojas × R$ 99,00 | R$ 495,00 | R$ 2.500,00 | Custo de R$ 500,00/loja só de Pluggy — inviável |
| Conciliação como add-on de R$ 49,00 | — | R$ 2.500,00 | Precisa de **52 lojas** pagando o add-on só para empatar o mínimo |
| Conciliação como add-on de R$ 99,00 | — | R$ 2.500,00 | Precisa de **26 lojas** pagando o add-on só para empatar |
| 100 lojas conectadas | — | R$ 2.500,00 | R$ 25,00/loja — começa a caber num add-on |
| 500 lojas conectadas | — | R$ 2.500,00 | R$ 5,00/loja — vira vantagem competitiva |

Empate aqui é só o mínimo da Pluggy: não inclui suporte, infra, imposto nem
margem. **Conclusão: contratar Pluggy Dados agora destruiria a margem do piloto.**
A Pluggy vira viável como add-on premium a partir de ~26–52 lojas pagantes pelo
recurso, ou antes se houver condição de startup negociada (a confirmar com o
comercial — não cotado).

O produto Pagamentos (R$ 500,00/mês) empataria com 11 lojas a R$ 49,00 ou
6 lojas a R$ 99,00, mas ele resolve cobrança Pix, não leitura do extrato inteiro:
só concilia o que foi cobrado por ele.

## 4. Desenho da conciliação (independente da fonte)

O ponto central: construir **um motor de conciliação com fonte plugável**.
A fonte pode ser Pluggy amanhã, importação OFX/CSV hoje e webhook de Pix de um
PSP depois — o casamento com as parcelas é o mesmo código.

### Entrada (fonte bancária)
- Uma conexão por loja (item/conta), com consentimento do dono da conta.
- Ingestão idempotente pelo `id` da transação da fonte: reprocessar webhook ou
  reimportar extrato nunca duplica lançamento.
- Guardar o mínimo necessário (data, valor em centavos, tipo, descrição,
  pagador quando houver, status); dado bancário bruto não vai para tela pública
  nem para log.
- Transação `PENDING`/agendada não baixa parcela; só `POSTED`.
- `transactions/deleted`/estorno: reabre a parcela ou gera alerta — nunca apaga
  a baixa em silêncio.

### Casamento (matching) com as parcelas
Candidatas: parcelas abertas, vencidas e saldos parciais da loja.
Pontuação por crédito bancário:

1. `txid`/referência exata da parcela (quando a fonte devolver) — casamento forte.
2. Valor exato em centavos igual ao saldo da parcela.
3. Documento/nome do pagador igual ao cliente do contrato.
4. Data dentro da janela esperada (vencimento − alguns dias até hoje).
5. Candidata única: se duas parcelas têm o mesmo valor e o mesmo pagador
   provável, é ambíguo por definição.

### Regras de decisão
- **Baixa automática** só no caso inequívoco: referência exata + valor exato +
  `POSTED` + candidata única. (No piloto, mesmo esse caso começa como sugestão.)
- **Sugestão em 1 toque**: valor exato + pagador compatível + candidata única.
  A loja confirma; o sistema registra quem confirmou e quando.
- **Fila de revisão**: valor igual para várias parcelas, pagamento parcial,
  valor maior que o saldo, pagador terceiro (parente pagando pelo cliente),
  crédito sem parcela correspondente, parcela vencida sem crédito.
- **Fora do alcance bancário**: pagamento em dinheiro no balcão continua manual —
  a conciliação não pode tratar "sem crédito no banco" como "não pagou".

### Telas mínimas
- Fila "Conciliar hoje": créditos novos × parcela sugerida, confirmar/recusar.
- Não conciliados dos dois lados: crédito sem parcela; parcela vencida sem crédito.
- Histórico de baixas com origem (manual, sugestão confirmada, automática) e
  possibilidade de desfazer com motivo.

## 5. Caso ilustrativo (fictício, só para dimensionar)

Loja com 300 clientes ativos e ~600 parcelas/mês, 80% pagas por Pix:

- Hoje: 480 conferências manuais de extrato por mês.
- Com sugestão em 1 toque casando, por hipótese, 85% dos Pix sem ambiguidade:
  ~408 baixas viram um toque; ~72 caem na fila de revisão; 120 em dinheiro
  seguem manuais. O ganho real depende da taxa de casamento medida no piloto —
  é ela que decide se o add-on se paga, não a promessa do fornecedor.

## 6. Alternativas comparadas

| Rota | Custo fixo | O que concilia | Limite |
|---|---|---|---|
| Baixa manual (Fase 0 atual) | R$ 0 | Tudo, na mão | Tempo da loja; erro humano |
| Importação OFX/CSV do extrato | R$ 0 de fornecedor | Extrato inteiro, com o mesmo motor de casamento | Loja precisa exportar e subir o arquivo |
| Pix dinâmico via PSP com webhook | Variável por transação (a cotar) | Só Pix cobrado pelo sistema, com confirmação automática e txid garantido | Não lê o resto do extrato; muda a chave/fluxo de recebimento da loja |
| Pluggy Pagamentos | R$ 500,00/mês mínimo | Pix cobrado pela Pluggy | Idem acima, com mínimo mensal |
| Pluggy Dados (Open Finance) | R$ 2.500,00/mês mínimo | Extrato inteiro, automático, multi-banco | Custo fixo alto para o piloto; pagador/txid nem sempre vêm |

## 7. Comparação: a mesma conta no MyFin

O mesmo motor serviria para conciliar o planejamento com o extrato real do
usuário. Mas o ticket de referência (R$ 199,90/ano ≈ R$ 16,66/mês) exigiria
~150 assinantes Essencial só para empatar o mínimo de R$ 2.500,00 — é a mesma
decisão import-first × Pluggy-first já registrada no doc 11 do MyFin, ainda aberta.

## 8. Recomendação em fases

1. **Agora (sem custo de fornecedor):** motor de conciliação + importação
   OFX/CSV + fila de revisão. Valida a taxa de casamento e a dor real das
   5 lojas do piloto sem comprometer margem.
2. **Se o Pix dominar os recebimentos:** avaliar Pix dinâmico via PSP com
   webhook (txid garantido, baixa automática de verdade) e cotar custo por
   transação contra o ticket da loja.
3. **Pluggy Dados como add-on premium** quando houver base para empatar o
   mínimo (52 lojas a +R$ 49,00 ou 26 a +R$ 99,00), ou condição comercial
   melhor negociada. O trial de 15 dias serve para um teste técnico fechado
   com uma conta real consentida — não para prometer o recurso em venda.

Critério de parada do piloto de conciliação: se a sugestão automática/1-toque
casar menos de ~70% dos créditos Pix ou gerar qualquer baixa errada sem alerta,
não vira recurso pago; volta para revisão assistida.

## 9. Decisões que são do Fabio

- Autorizar ou não a Fase 1 (motor + OFX/CSV) como próximo passo de produto.
- Se quiser, cotação formal com a Pluggy (condição startup, volume incluso,
  excedente) — nada foi pedido a eles neste estudo.

## 10. E uma solução open source para o Open Finance?

Pergunta do Fabio em 16/12/2026. Resposta curta: **o código pode ser open
source; o acesso aos dados, não.** São três camadas diferentes:

1. **Aplicação e motor de conciliação** — reutilizável em código aberto.
   A pesquisa registrada no doc 11 do MyFin comparou 13 projetos brasileiros
   (SimpleFinance, Haven, cata-centavo, pluggy-mcp-server etc.) e concluiu que
   não existe base SaaS multiusuário pronta, só referências por camada. O Haven,
   por exemplo, é MIT e tem abstração de provedor (`pluggy` | `mock`), mas a
   sincronização real continua sendo via Pluggy, com credenciais próprias.
2. **Cliente/conector da API** — também pode ser aberto. Há MCPs e guias open
   source de implementação (consentimento, FAPI, mTLS, registro dinâmico), mas
   eles pressupõem credenciais de uma instituição participante: código aberto
   não emite credencial nem consentimento.
3. **Direito de acesso aos dados** — é a camada regulada. Pelos critérios
   oficiais do Open Finance Brasil, participam instituições financeiras e de
   pagamento autorizadas pelo Banco Central; entidade não autorizada só recebe
   dados transacionais por **parceria** com instituição participante, com
   consentimento do cliente e responsabilidade da instituição pela segurança e
   pelo sigilo do compartilhamento. É exatamente esse papel que agregadores
   como Pluggy e Belvo vendem — e é ele que custa o mínimo mensal.

Consequências para o Prazo Certo:

- Trocar a Pluggy por um projeto open source **não zera o custo**: o projeto
  aberto continua precisando de Pluggy/Belvo (ou de parceria própria com
  instituição autorizada, com auditoria e responsabilidade regulatória —
  desproporcional para o piloto).
- O MeuPluggy gratuito é pessoal (próprios bancos, até 5 conexões): serve para
  validar com dados do próprio Fabio, não como rota comercial para as lojas
  conectarem as contas delas dentro do produto.
- O que **é** genuinamente gratuito e aberto é a rota já recomendada na
  seção 8: motor de conciliação próprio (código nosso, reaproveitando padrões
  MIT como referência) alimentado por importação OFX/CSV — e, depois, a mesma
  fonte plugável recebe Pluggy/Belvo quando a base pagar o mínimo.

Fontes desta seção: critérios de participação do Open Finance Brasil
(https://openfinancebrasil.org.br/criterios-de-participacao/), doc 11 do
repositório prototipo-my-fin e README do Haven
(https://github.com/lucas-lima-s/uniquedev).

## 11. API gratuita ou de baixíssimo custo? A ideia do MeuPluggy por cliente

Pergunta do Fabio em 16/12/2026: existe API de Open Finance gratuita ou
escalável a baixíssimo custo? E se cada cliente tiver o seu MeuPluggy gratuito
(até 5 contas), configurado manualmente na implantação?

### 11.1 Gratuito para produto comercial: não existe

- Sandbox é gratuito (dados fictícios) e o trial comercial da Pluggy é de
  15 dias. Produção com contas de terceiros é produto pago em todos os
  agregadores pesquisados.
- O MeuPluggy é gratuito **para uso pessoal**: até 5 conexões ativas, todas do
  mesmo titular, atualização a cada 24 horas, sem atualização manual,
  autorização de leitura por 1 ano. A documentação oficial é explícita:
  "apenas para uso pessoal (até 5 conexões, sem uso comercial)" e, para contas
  de outras pessoas dentro de um produto, "o Meu Pluggy não atende esse caso".

### 11.2 A ideia MeuPluggy por cliente: tecnicamente funciona, comercialmente não

Tecnicamente, cada dono criaria MeuPluggy + Dashboard, conectaria o banco da
loja e entregaria Client ID/Secret para a instância dele ler as transações.
A própria página de preços da Pluggy reconhece que o conector MeuPluggy
funciona como proxy gratuito — e lista os limites: onboarding em 3 etapas,
perda de controle sobre quais bancos estão conectados, teto de 5 conexões,
sem SLA nem contrato, e migração futura sem portabilidade de histórico.

Para o Prazo Certo, os problemas práticos somam aos contratuais:

- **Termos**: uso comercial/produto para terceiros exige plano pago. Construir
  recurso vendido (ainda mais na oferta Private de alto ticket) sobre um plano
  pessoal gratuito expõe a operação a bloqueio sem aviso e sem suporte.
- **Conta da loja**: o gratuito é pessoal, do mesmo titular; conta PJ da loja
  e sócios diferentes tendem a não encaixar no desenho.
- **Frescor**: atualização a cada 24h e sem sync manual — a conciliação vira
  D+1, não "caiu o Pix, baixou a parcela".
- **Credencial**: Client Secret de cada cliente sob nossa guarda, com acesso
  amplo à API dele; vazamento ou mau uso vira problema nosso.
- **Operação manual**: configurar conta a conta não escala e vira suporte
  permanente (consentimento expira em 1 ano, banco desconecta, dono troca de
  celular). O custo sai do fornecedor e entra no tempo do Fabio.

Uso legítimo do MeuPluggy: validar o motor de conciliação com as **próprias**
contas do Fabio, de graça, antes de pagar qualquer fornecedor.

### 11.3 Baixíssimo custo legítimo: revendedores por conexão

Pesquisa de 16/12/2026 encontrou uma camada nova entre o MeuPluggy e os
agregadores grandes: empresas que revendem acesso Open Finance por conexão,
apoiadas em instituição regulada parceira. Preços publicados (a confirmar em
contrato, com diligência — são fornecedores novos e pequenos):

| Fornecedor | Modelo publicado | Observações |
|---|---|---|
| RPG Connecta | R$ 9,99/conexão ativa/mês, sem setup nem mínimo, sandbox grátis | REST/OpenAPI + MCP, webhooks assinados, contraparte com nome/CPF-CNPJ quando o banco envia; não é tempo real; limite publicado de 20 conexões ativas por ambiente e gateway de cobrança ainda não habilitado na doc — maturidade a validar |
| Polp | Plano mensal + consentimento ativo cobrado à parte por faixa | Parceiro regulado nomeado nos termos: Celcoin IP (antes, Pluggy para contas antigas); CNPJ e termos públicos; sandbox sem plano ativo; tabela de preços não localizada publicamente — um relato em rede social cita ~R$ 150/mês, **não verificado** |
| Banco MCP | PJ R$ 99,90/mês com 4 conexões (+R$ 19,90/extra), API REST | Desenho de assinatura por empresa (contas próprias), agregador sub-processador não nomeado na página; embutir em produto para terceiros precisa de confirmação contratual |
| Openi (via parceiro) | R$ 249,90/mês com 5 conexões (+R$ 5/extra) | Contratação pela própria empresa titular; preço de parceria específica |
| Pluggy Dados | R$ 2.500,00/mês mínimo, até 500 conexões | Referência enterprise; Belvo Launch com preços conflitantes nas fontes (US$ 1.000/mês e valores em R$ divergentes) — só cotando |

Conta com o modelo por conexão (ex.: R$ 9,99): 5 lojas = R$ 49,95/mês;
24 lojas (2 implantações Private/mês por um ano) = R$ 239,76/mês contra
renovação de 24 × R$ 497,00. Mesmo a R$ 99,90/loja, cabe na renovação Private
e num add-on de conciliação da trilha fundadora. **Isso muda a recomendação
da seção 8 se o fornecedor passar na diligência**: Open Finance deixa de ser
"premium com base" e pode entrar cedo, por conexão.

### 11.4 Alternativas sem Open Finance (custo por uso)

- **OFX/CSV + motor próprio**: custo de fornecedor zero, deploy na infra
  existente. Continua sendo a base e o plano B de qualquer fornecedor.
- **Pix dinâmico via PSP na conta da própria loja** (configuração manual
  legítima, porque a conta e o contrato são da loja): webhook com txid
  garantido e baixa em tempo real, só do Pix cobrado pelo sistema. Preços
  públicos pesquisados: Asaas R$ 1,99/Pix recebido; Stark Bank
  R$ 0,15 + R$ 0,50 por QR dinâmico; Efí 1,19% por QR dinâmico. Atenção à
  conta: 480 Pix/mês custam R$ 312,00–955,20/mês nesses modelos — para
  crediário com muitas parcelas, sai mais caro que a conexão Open Finance;
  só fecha repassando o custo ou cobrando add-on.
- **API do próprio banco da loja**: alguns bancos oferecem API de extrato/Pix
  para o correntista PJ; cada banco é uma integração e uma aprovação —
  viável caso a caso na implantação Private, não como produto único.

### 11.5 Estratégia recomendada

1. **Não** vender conciliação sobre MeuPluggy de cliente. Usar MeuPluggy só
   para validar o motor com dados do próprio Fabio.
2. Diligência curta em 2 revendedores por conexão (Polp e RPG Connecta):
   parceiro regulado e enquadramento na Resolução Conjunta 21/2026 (entidade
   parceira/auditoria), suporte a conta PJ, frequência real de atualização,
   campos de contraparte/txid, webhook, retenção/exclusão, SLA, trava de
   preço, portabilidade na saída e limite de conexões.
3. Piloto técnico em sandbox + 1 conexão real consentida, medindo taxa de
   casamento do motor (critério da seção 8: ≥ ~70% dos Pix, zero baixa
   errada sem alerta).
4. Arquitetura de deploy barato: um serviço central de conciliação (worker +
   webhook HTTPS na VPS existente) com credenciais cifradas por loja e
   adaptador por fornecedor; instâncias das lojas continuam isoladas e só
   recebem sugestões de baixa. Trocar de fornecedor vira trocar o adaptador.
5. Precificação: conciliação como add-on (fundadora) ou item da renovação
   Private, sempre acima do custo por conexão — margem nasce do serviço,
   não de esconder custo de fornecedor.

Fontes desta seção (consultadas em 16/12/2026): documentação oficial Meu
Pluggy (docs.pluggy.ai/pt/docs/guides/meu-pluggy-personal-use), página Meu
Pluggy e preços da Pluggy (pluggy.ai/meu-pluggy, pluggy.ai/precos), termos e
docs da Polp (polp.com.br/termos), docs do RPG Connecta
(rpgcapital.com.br/developers/connecta-docs/pt), página do Banco MCP
(banco.mcp.ai), página Openi/Consultor.app e tabelas públicas de Pix de
Asaas/Stark Bank/Efí via comparativos datados de ago–dez/2026. Preços de
fornecedores novos são os publicados nas páginas deles e precisam de
confirmação contratual antes de qualquer promessa de venda.

## 12. Benchmark de revendedores (16/12/2026)

A pedido do Fabio, foi feito benchmark aprofundado de todos os revendedores
de acesso Open Finance de baixo custo localizáveis publicamente:
[BENCHMARK-REVENDEDORES-OPEN-FINANCE.md](BENCHMARK-REVENDEDORES-OPEN-FINANCE.md),
com inventário A/B/C/D, fichas, matriz de dados campo a campo, custos em
1/5/24/52/100 conexões, pontuação ponderada, promessas vs. evidência,
perguntas prontas aos finalistas e fontes.

Ranking: **Malvo 76 · Polp 69 · Openi 68 · RPG Connecta 61 · Banco MCP 61 ·
TecnoSpeed 58 · Xkey 50** (baseline Pluggy 76, Belvo 66). Custo em 5/24
lojas: Malvo R$ 230,00/R$ 230,00; RPG R$ 49,95/R$ 239,76 (acima do teto de
20 conexões, hipotético); Openi R$ 279,90/R$ 374,90; Banco MCP
R$ 199,90/R$ 338,50; Polp sem preço público; Pluggy R$ 2.500,00/R$ 2.500,00.

A recomendação da seção 11.5 **muda de ênfase, não de direção**: em vez de
diligência genérica em Polp + RPG, a ordem passa a ser **Malvo primeiro**
(melhor custo×dado de contraparte), **Polp segundo** (parceiro regulado
nomeado, preço a cotar), **Openi terceiro** (frescor), TecnoSpeed cotada em
paralelo e RPG só como piloto descartável ≤20 lojas. Continuam valendo: nada
de MeuPluggy de cliente, motor com fonte plugável, OFX/CSV como plano B e
critério de parada de ~70% de casamento. Novo gargalo explicitado: a
Resolução Conjunta 21/2026 (entidade parceira, auditoria anual CVM, vedação
de repasse) — nenhum revendedor barato publica o enquadramento, e isso é a
primeira pergunta aos finalistas. Nenhum contato foi feito com fornecedores.

## 13. Decisão: importação primeiro (16/12/2026, 19:27)

O Fabio decidiu: **"vamos focar em importação"**. Ou seja, o caminho da
conciliação é a **Fase 1 por importação OFX/CSV** (seção 8, item 1), e
**não** o contato com revendedores (Malvo/Polp) agora — nenhum fornecedor
foi contatado, nenhum rascunho foi enviado.

Implementado na mesma noite: motor de conciliação com fonte plugável
(`reconciliation.py`), importação OFX/CSV com mapeamento de colunas e
deduplicação, sugestões com nível de confiança (exato/provável/manual),
confirmação humana em 1 toque gerando pagamento normal auditável, fila de
créditos sem casamento, histórico de importações e taxa de casamento na
tela (critério de parada de ~70% da seção 8). Guia em
[CONCILIACAO-IMPORTACAO.md](CONCILIACAO-IMPORTACAO.md).

Revendedor Open Finance continua sendo a rota futura para automatizar a
fonte (benchmark da seção 12 guardado), a reabrir quando a taxa de
casamento medida e a base de lojas justificarem — o motor não muda.
