# Benchmark — Revendedores de acesso Open Finance de baixo custo (Brasil)

Data da consulta: 16/12/2026 · Projeto: Prazo Certo (conciliação de parcelas
de crediário com créditos bancários, multi-loja)
Método: fontes públicas, primárias primeiro; nenhum cadastro, contato,
credencial ou dado real. Preços são os publicados nas páginas dos fornecedores
na data da consulta e precisam de confirmação contratual antes de qualquer
promessa de venda.

Legenda: **[F]** fato em fonte primária do fornecedor · **[I]** inferência ·
**[NV]** não verificado / não publicado / fonte secundária.

Preços de referência do Prazo Certo: fundadora R$ 697,00 + R$ 99,00/mês/loja;
Private R$ 7.900,00/12.000,00/16.000,00 de implantação + renovação de
R$ 497,00/mês, teto de 2 implantações/mês.

---

## 1. Resumo executivo

1. **Existe uma camada real de revendedores por conexão** entre o MeuPluggy
   pessoal gratuito (proibido para uso comercial) e os agregadores enterprise
   (Pluggy Dados a partir de R$ 2.500,00/mês [F]). Os preços públicos vão de
   R$ 9,99/conexão/mês sem mínimo (RPG Connecta) a pisos de
   R$ 199,90–279,90/mês (Banco MCP Enterprise, Malvo Business, Openi Starter).
2. **Ranking ponderado (0–100, critérios na seção 7):**
   **Malvo 76 · Polp 69 · Openi 68 · RPG Connecta 61 · Banco MCP 61 ·
   TecnoSpeed/PlugBank 58 · Xkey SAX 50.** Baseline classe C fora do ranking
   de revendedores: Pluggy 76 (perde no custo, ganha em tudo o resto) e
   Belvo 66 (com inelegibilidade provável do segmento).
3. **Custo em 5 / 24 lojas (1 conexão por loja):** Malvo R$ 230,00 / R$ 230,00;
   RPG R$ 49,95 / R$ 239,76 (este último acima do teto documentado de 20
   conexões, portanto hipotético); Openi R$ 279,90 / R$ 374,90; Banco MCP
   R$ 199,90 / R$ 338,50; Polp não calculável (preço não público); Pluggy
   R$ 2.500,00 / R$ 2.500,00.
4. **Nenhum fornecedor entrega txid/endToEndId do Pix no extrato** de forma
   documentada [F ausência nos esquemas publicados]. A conciliação dependerá
   de valor + data/hora + CPF/CNPJ da contraparte (quando o banco envia) +
   descrição, com fila de revisão para ambíguos. Quem melhor entrega
   contraparte com documento é a **Malvo** (`paymentData` nome + CPF/CNPJ
   [F]), seguida de Polp (documento bruto; nome enriquecido só para CNPJ [F])
   e RPG (nome + documento quando o banco envia [F]).
5. **O gargalo é regulatório, não técnico.** A Resolução Conjunta 21/2026
   criou instituição integradora × entidade parceira, exige consentimento
   expresso por parceira, auditoria anual por auditor registrado na CVM e
   veda repassar os dados a terceiros (art. 38, XII–XIII) [F, texto da norma].
   Nenhum revendedor barato publica como se enquadra nisso. Preço baixo sem
   resposta a "quem é a integradora, quem é a parceira identificada no
   consentimento, onde está o atestado anual?" é risco, não economia [I].
6. **Recomendação:** piloto em duas trilhas — **Malvo** (melhor custo×dado) e
   **Polp** (mais completo e com parceiro regulado nomeado, Celcoin), com
   **Openi** como terceira opção pelo frescor (4–8 atualizações/dia [F]) e
   **TecnoSpeed** cotada em paralelo como alternativa madura de ERP.
   RPG só para piloto descartável de até 20 lojas, se responder quem é o
   provedor regulado. Critérios de parada na seção 9.

---

## 2. Método, estratégia de busca e inventário

Buscas em português e inglês variando: API Open Finance por conexão /
pay-as-you-go / sem mensalidade mínima; revendedor/camada sobre agregador;
Open Finance para SaaS/ERP/desenvolvedores; MCP Open Finance com API REST PJ;
embedded Open Finance reseller Brazil pricing; nomes de parceiros regulados
(Celcoin, Pluggy) + parceiro; VAN/BaaS/GitHub como controle de saturação.
As últimas buscas só reciclaram os mesmos nomes — sinal de saturação [I]:
é improvável existir outro revendedor pay-as-you-go com preço público
indexado em 16/12/2026; os demais escondem preço atrás de contato.

Classificação: **A)** revendedor API multi-cliente (núcleo) ·
**B)** assinatura por empresa para contas próprias (só serve se embutir em
produto de terceiros for contratualmente possível) · **C)** agregador/
instituição direta (baseline) · **D)** produto final que não revende acesso.

### A) Revendedores API multi-cliente — fichas na seção 4
Malvo · Polp · Openi · RPG Connecta · Banco MCP (Enterprise) ·
TecnoSpeed/PlugBank · Xkey SAX. (Sensedia é camada tecnológica para quem já
tem licença/parceiro ITP — inventariada, fora do ranking [F].)

### B) Assinatura por empresa / contas próprias
UPX MCP Financeiro (revenda vedada nos termos [F] — fora); Snabber
(R$ 19,90–89,90/mês com API/MCP [F]); Banco MCP planos PF/PJ (contas
próprias); Openi via parceiro Consultor.app (R$ 249,90/mês, 5 conexões [F] —
preço de canal, difere do preço devs, ver ficha); MeuPluggy (grátis, uso
pessoal, proibido comercial [F] — só validação com contas do próprio Fabio).

### C) Agregadores/instituições diretas — baseline na seção 5
Pluggy · Belvo · Klavi · Quanto · Celcoin direto · Cumbuca · Iniciador ·
Lina Open X · Catalisa (camada sobre Pluggy, não agregador [F]).

### D) Produto final, não revende (inventário resumido)
AgentePro (SaaS de turismo que consome Malvo e cobra R$ 6,00/conexão/mês da
agência [F] — evidência de preço downstream: atacado ~R$ 4,00 → varejo
R$ 6,00 [I]); LAPI, Manio, Apurio, Kontamos, Pierre/Organizze/Mobills (apps
PF/PJ com Open Finance embutido); ERPs com Open Finance via Pluggy (Conta
Azul, Omie, MarketUP, Bimer/Alterdata, Nibo); Dattos (conciliação/tesouraria);
Datanomik (tesouraria B, licença C alegada [NV]).

### Excluídos com motivo
Plaid/Tink/TrueLayer/Yapily (não operam no Brasil); Dock/Matera/Fitbank/
Swap/QI Tech/Pomelo/Pismo/Zoop/Bankly (BaaS/core, não revenda barata de
dados); VANs Nexxera/Accesstage/Finnet (arquivo CNAB, não Open Finance);
Ozone/TecBan (infra para instituições); projetos open-source sobre MeuPluggy
(sem provedor/licença, não contratáveis); APIs proprietárias de banco único.

---

## 3. O ponto regulatório que atravessa todo o benchmark

Fontes primárias: texto consolidado da Resolução Conjunta 1/2020 já alterado
pela RC 21/2026 (BCB) e critérios oficiais de participação do Open Finance
Brasil. Leitura abaixo é [I] a partir da norma — não é parecer jurídico.

- Participantes do Open Finance são só instituições autorizadas pelo BCB [F].
  Empresa não autorizada entra apenas como **entidade parceira** de uma
  participante (instituição integradora) [F].
- A RC 21/2026 (22/10/2026) qualificou como contrato de parceria qualquer
  compartilhamento de dado cadastral/transacional ou derivado identificável,
  com exceção única de quem atua **exclusivamente como operador LGPD** [F].
- Exige consentimento expresso **para cada entidade parceira**, dado no
  ambiente da integradora, com identificação clara da parceira; due
  diligence prévia; capacidade atestada por auditor independente registrado
  na CVM e reverificada **no mínimo anualmente**; eliminação dos dados ao
  fim da finalidade [F].
- Veda substabelecimento e veda à parceira estruturar modelo para
  compartilhar os dados recebidos com terceiros, inclusive derivados
  (art. 38, XII–XIII) [F]. BCB pode vetar/suspender parceria [F].
- Transição: relação de parceiras devia ser enviada até 01/12/2026 [F].

**Consequência prática [I]:** o modelo "revendedor compra uma conexão e
repasse dado bruto para N SaaS/lojas" é exatamente o desenho vedado. O
desenho lícito é: cada recebedor final é entidade parceira própria da
integradora (com auditoria anual — custo fixo que nenhum preço por conexão
inclui publicamente), ou o intermediário é mero operador LGPD processando
por instrução do controlador. Para o Prazo Certo, contratar direto um
agregador/integrador tende a torná-lo entidade parceira, com due diligence,
atestado CVM anual e consentimento de cada loja identificando o Prazo Certo.
Custo dessa auditoria para empresa pequena: **[NV] não publicado** — é o
custo oculto a cotar antes de vender conciliação como recurso.

Pergunta de qualificação para qualquer finalista: *quem é a instituição
integradora (nome+CNPJ), quem aparece como entidade parceira no
consentimento da loja, e onde está o atestado anual?*

---

## 4. Fichas — classe A (e B que pode embutir)

### 4.1 Malvo (Elevatte Technology LTDA, CNPJ 60.843.266/0001-28) — 76/100
- **Preço [F]:** Business R$ 230,00/mês que voltam como crédito de uso do
  mês; acima do crédito, R$ 4,00/consentimento (1–1.000), R$ 3,80
  (1.001–3.000), R$ 3,10 (3.001–5.000), R$ 2,05 (5.001+). Personal
  R$ 79,00/mês até 10 consentimentos sem excedente — elegibilidade para uso
  comercial multi-loja **[NV]**, não assumida. Sandbox grátis. Histórico de
  três modelos de cobrança em poucos meses (pay-as-you-go → créditos
  pré-pagos → planos) = instabilidade comercial [F/I].
- **Dados [F]:** contas/saldos, transações com `paymentData.payer/receiver`
  (nome, CPF/CNPJ, agência/conta, ISPB/COMPE) quando disponível, cartões/
  faturas, investimentos, empréstimos, identidade; histórico até 365 dias
  na sync inicial; categorização própria (~130 categorias, editável).
  Ressalva [F]: contraparte falta em tarifas, portabilidade, resgates, lote
  TED/Pix/boleto, **depósitos abaixo de R$ 2.000,00** e cartão de débito —
  relevante para parcela pequena. txid Pix: **[NV] não documentado**.
- **Frescor [F]:** auto-sync 1–3×/dia, webhooks `transactions/created|
  updated|deleted`, reconciliação noturna recomendada. Não é tempo real.
- **Jornada [F]:** desenhada para Cliente PJ + usuários finais; widget
  Connect + SDKs (incl. Flutter); PJ simulado no sandbox. Revenda proibida
  apenas "fora do modelo expressamente contratado" — o modelo multi-loja
  precisa estar expresso na proposta [F/I].
- **Regulatório/LGPD:** declara **não** ser instituição participante e
  **não nomeia** quem é [F]. Clientes terceiros citam Celcoin como parceira
  — evidência secundária **[NV]**. DPA/SLA/subprocessadores integram o
  contrato, conteúdo não público verificado; Malvo operadora, cliente
  controlador; sem treino de IA com dados [F].
- **Maturidade:** empresa jovem (termos de 09/2026) [I]; docs extensas e
  changelog ativo [F]; prova downstream real (AgentePro, Rekeep, Focca-Ai
  citam Malvo em termos/políticas [F]).
- **Integração/saída [F]:** REST, webhooks, sandbox PJ grátis; exportação em
  30 dias pós-encerramento. Rate limit geral [NV].

### 4.2 Polp (Polp Tecnologia LTDA, CNPJ 63.588.124/0001-50) — 69/100
- **Preço:** plano mensal (Starter/Pro/Ultra) + consentimento ativo
  pós-pago por faixa [F]; **valores não extraíveis do texto público** e
  termos remetem à tabela vigente na cobrança — **sem trava de preço** no
  plano padrão [F/I]. Relato de terceiro de ~R$ 150/mês é **[NV]**. Sandbox
  grátis sem plano; sem fidelidade; cobrança via Stripe [F]. Contratante
  obrigatoriamente PJ com CNPJ ativo [F].
- **Dados [F]:** contas/saldos/limites, cartões/faturas, investimentos,
  crédito, câmbio, recorrências; transação com data/hora ISO, tipo,
  crédito/débito, valor; contraparte bruta `partie_cnpj_cpf` + ISPB/agência/
  conta; nome enriquecido **só para CNPJ** e pode vir nulo na 1ª resposta —
  pagador PF do crediário fica só no documento bruto [F/I]. Status
  pendente/liquidado não consta nos campos publicados [F ausência]. txid:
  **[NV]**. Histórico até ~12 meses conforme instituição [F].
  Categorização própria com IA (subprocessador OpenAI/EUA, sem treino [F]).
- **Frescor [F]:** sync de transações ~3h e saldo ~1h47 dentro da cota do
  Open Finance; saldo manual em tempo real sob demanda (consome cota);
  webhooks assinados HMAC-SHA256; retry de webhook [NV].
- **Jornada [F]:** cliente autoriza no banco; consentimento hoje só por
  prazo indeterminado; link de uso único; revogação via API e na plataforma
  do integrador; `redirectUrl`/MCP só em Pro/Ultra.
- **Regulatório/LGPD [F]:** parceiros nomeados com CNPJ — **Celcoin IP S.A.
  13.935.893/0001-09** (atual) e Pluggy Brasil IP 37.943.755/0001-30 (contas
  anteriores a 16/08/2026). DPA público, cliente controlador/Polp
  operadora, incidente em 24h, subprocessadores listados. RC 21/2026:
  nenhuma menção pública localizada **[NV]**; substabelecimento multi-loja
  precisa de resposta escrita [I]. Responsabilidade do cliente por dados
  sem limite × Polp limitada a 6 meses de pagamentos [F] — negociar.
- **Maturidade [F]:** SLA público 99,5%, status page, suporte Sev1 em 1h;
  empresa com ~13 meses [NV primário]; docs com v1 legado/v2/v3 coexistindo.
- **Saída [F]:** sem fidelidade; **dados excluídos 6 dias após consentimento
  expirado/rejeitado** — exige espelhar histórico no Prazo Certo [I].

### 4.3 Openi (Gargo Tech S.A., CNPJ 51.066.584/0001-39) — 68/100
- **Preço [F]:** Starter R$ 279,90/mês, 5 consentimentos ativos,
  +R$ 5,00/extra, só conta corrente e investimentos, 4 atualizações/dia;
  Professional R$ 629,90, 50 incluídos, +R$ 4,00, todos os produtos;
  Premium R$ 839,90, 250 incluídos, +R$ 2,00, 8 atualizações/dia (página
  devs). **Preço conflitante por canal [F]:** parceria Consultor.app anuncia
  R$ 249,90/mês com 5 conexões +R$ 5,00/extra, contratação pela própria
  empresa titular. Site principal vende sob proposta.
- **Dados [F/NV]:** contas/saldos/transações com descrição original, tipo de
  operação, payer/payee — **documento da contraparte não confirmado** [NV];
  cartão fora do Starter; investimentos; histórico [NV]; txid [NV].
- **Frescor [F]:** 4–8 atualizações automáticas/dia por plano, forçadas só
  no Enterprise — melhor frescor documentado entre os revendedores.
- **Jornada [F]:** desenho explícito de produto para terceiros ("your
  customer authorizes, your product gets the data"), foco ERP; connect
  sessions hospedadas, webhooks, sandbox, trial 7 dias. Termos genéricos de
  licença não transferível exigem confirmar escopo embutido em contrato [I].
- **Regulatório/LGPD:** parceiro regulado **não nomeado** nos documentos
  públicos [NV]; DPA público; retenção sem prazos numéricos [F/NV].
- **Maturidade [F autodeclarado]:** case Fiotec com 4.000 contas, finalista
  Open Finance Awards 2026; sem SLA público localizado.

### 4.4 RPG Connecta (RPG Capital, CNPJ 57.114.756/0001-89) — 61/100
- **Preço [F]:** R$ 9,99/conexão ativa/mês, setup R$ 0, mínimo R$ 0, sandbox
  grátis sem prazo, sem desconto por volume. **Teto de 20 conexões ativas e
  10 chaves por usuário/ambiente** [F] — acima disso o preço publicado não
  se aplica. Contradição interna: doc diz que o gateway de cobrança não
  está habilitado e, adiante, exige cartão via Asaas com cobrança dia 1 [F].
- **Dados [F]:** contas BANK/CREDIT e saldos em centavos; transações com
  data (hora não documentada), descrição, valor assinado, status
  POSTED/PENDING, tipo normalizado, categoria do banco; contraparte
  nome+CPF/CNPJ quando o banco envia; busca/resumo server-side. Não traz
  investimentos, empréstimos, fatura detalhada, KYC; histórico até 12 meses
  sem garantia; txid [NV ausência].
- **Frescor [F]:** snapshot, **não é tempo real**; `POST /sync` relê o
  snapshot e não força coleta; frequência do provedor [NV]; webhook
  assinado sem retry automático.
- **Jornada [F]:** login Google, sem cadastro de app, connect_url de 30 min,
  autorização no banco, PF e PJ se o banco compartilhar; **sem white-label**.
  Onboarding fricção zero [F] — bom para piloto, fraco para governança [I].
- **Regulatório/LGPD:** provedor/integradora **não nomeado** [F]; nenhuma
  evidência RC 21/2026 [NV] — red flag principal. Termo de compartilhamento
  pede dados cadastrais/investimentos/empréstimos muito além do que a API
  devolve [F] — consentimento desproporcional [I]. Empresa unipessoal [I],
  sem SLA/status page [F], suporte e-mail/WhatsApp.

### 4.5 Banco MCP (DL Web LTDA, CNPJ 20.873.739/0001-15) — 61/100
- **Preço [F]:** Enterprise R$ 199,90/mês, 10 conexões/**ciclo**,
  +R$ 9,90/extra, white-label, API REST + MCP. Conta toda conexão feita no
  ciclo, mesmo removida depois [F]. Planos PF/PJ são contas próprias (B).
- **Dados [F/NV]:** contas/saldos/transações/cartões/investimentos,
  `merchant_name`; **CPF/CNPJ da contraparte [NV]**, txid [NV], histórico
  [NV]. Webhook de movimentação é só "toque", sem valor/descrição [F].
- **Jornada [F/I]:** guia oficial de produto embutido com connect sessions e
  seção de revenda, mas termos proíbem "revenda indevida de acesso" — exige
  aditivo escrito [I]. Rate limit 2 req/s [F].
- **Regulatório [F]:** parceiro nomeado: **Pluggy** (CNPJ não consta [NV]).
  Red flag: também oferece bancos fora do Open Finance "via credenciais" —
  restringir contratualmente a Open Finance regulado [I].
- **Maturidade:** sem SLA; promessa "+800 instituições" × "mais de 100" no
  FAQ/docs [F] — promessa acima da evidência.

### 4.6 TecnoSpeed / PlugBank — 58/100
- **Produto [F]:** API Extrato Open Finance para software houses/ERP, 47+
  bancos (44 PF, 36 PJ), conta corrente + cartão em JSON padronizado, MCP
  nativo, sandbox imediato, produção em até 30 dias alegados.
- **Preço:** nenhum publicado [F ausência]. Relato secundário [NV] de
  R$ 1.500,00 de adesão + R$ 540,00/mês — não é cotação vigente.
- **Regulatório [F alegação primária]:** afirma ser registrada/credenciada
  no ecossistema Open Finance e assumir a regulação (FAPI, OAuth, mTLS).
  Verificação no diretório oficial e quem é a participante: [NV] nesta
  rodada. Contraparte com documento, frescor, webhook, txid: [NV].
- **Maturidade [I]:** empresa de APIs B2B desde 2008 segundo perfil de
  terceiro [NV]; desenho white-label para software houses é o mais aderente
  ao Prazo Certo entre os A — vale cotar, não assumir preço.

### 4.7 Xkey SAX OpenFinance — 50/100
- **Produto [F]:** API REST de extrato/saldo para qualquer sistema; token da
  empresa licenciada cadastra/consulta contas de qualquer titular via
  `X-Cnpj`; link de consentimento; rotina de busca 04h/10h/14h; extrato traz
  `cnpj_cpf` de quem pagou/recebeu quando o banco informa [F] — campo-chave
  para conciliação [I].
- **Preço:** nenhum publicado [F ausência]. Provedor Open Finance por trás:
  não nomeado [NV]. Doc fala em contas próprias/filiais/grupo — grupo não é
  cliente SaaS terceiro [I]; permissão de revenda a lojas precisa de
  confirmação contratual.

### Fora do núcleo
- **UPX MCP Financeiro:** termos vedam revender/sublicenciar sem autorização
  e só permitem contas próprias/grupo; só MCP, sem API REST de dados [F].
  Termos com placeholders jurídicos literais e cobrança USD × BRL [F] —
  red flags de maturidade do produto financeiro.
- **Sensedia:** camada tecnológica multi-lojista sobre licença/parceiro ITP
  de terceiros; não é compra de prateleira [F].

---

## 5. Baseline classe C (resumo)

- **Pluggy:** Dados a partir de R$ 2.500,00/mês com até 500 conexões ativas;
  Pagamentos a partir de R$ 500,00/mês; produtos e mínimos separados;
  excedente por requisição sem preço publicado [F]. Dados até 12 meses,
  campos garantidos e condicionais; `paymentData` com nome/CPF-CNPJ da
  contraparte é opcional e a doc o associa a conectores diretos — **sem
  garantia documental em conector Open Finance regulado** [F/I]. Sem campo
  txid/endToEndId no extrato [F ausência]. Auto-sync 8–24h conforme
  assinatura; webhooks de transação; PJ com conectores Business; Connect
  customizável parcial; sandbox grátis e trial de 15 dias em produção [F].
  É a referência de maturidade — e o piso que os revendedores fatiam.
- **Belvo:** preços conflitantes [F]: página PT-BR R$ 1.500,00/mês, página
  global US$ 1.000/mês, terceiro citando R$ 6.000,00 na mesma URL PT-BR.
  Launch restrito a crédito/bancos/pagamentos/fintechs, proptech e telecom
  [F] — Prazo Certo provavelmente inelegível, cairia no Growth sob consulta
  [I]. Não orçável sem proposta.
- **Klavi:** bureau de Open Finance (crédito/risco, Pix), ITP do grupo, sem
  preço público [F] — não é extrato commodity para SaaS pequeno [I].
- **Quanto:** IP autorizada, oferta atual opaca, sem preço/docs públicos
  localizados [NV] — enterprise sob consulta, não verificável como barato.
- **Celcoin direto:** BaaS/infratech licenciada; extrato forte com
  endToEndId **se o dinheiro cair em conta Celcoin** [F]; sem tabela pública
  do módulo de dados; referências de mercado de BaaS citadas no próprio
  blog são altas [F]. Resolve trocando a conta de recebimento da loja, não
  lendo a conta atual dela barato [I].
- **Cumbuca:** proxy regulado transparente, cobra só consentimento usado,
  marca do cliente no consentimento [F]; sem preço público, onboarding com
  due diligence/contrato, posicionamento premium [F/NV imprensa] —
  tecnicamente ideal, comercialmente improvável agora [I].
- **Iniciador / Lina Open X:** ITPs autorizadas, infra enterprise/crédito,
  sem preço público (Lina com trial de 30 dias [F]) — qualificar só se os
  revendedores falharem na diligência.
- **Catalisa:** camada multi-tenant sobre a Pluggy, declara não ser
  participante nem agregador, precificação "em definição" [F] — soma custo
  sobre o piso, não reduz.

---

## 6. Matrizes

### 6.1 Dados campo a campo (o que importa para conciliar)
[F] documentado · [~] condicional/quando o banco envia · [NV] não documentado

| Campo | Malvo | Polp | Openi | RPG | Banco MCP | TecnoSpeed | Xkey | Pluggy |
|---|---|---|---|---|---|---|---|---|
| Contas/saldos | F | F | F | F | F | F | F | F |
| Transação valor/data/descrição | F | F (data/hora) | F | F (só data) | F | F | F | F |
| Status pendente/liquidado | F | NV | F (exemplo) | F | NV | NV | NV | F |
| Tipo operação (Pix/TED/boleto) | F | F | F | F | F | NV | NV | ~ |
| Contraparte nome | ~ | ~ (só CNPJ) | F (payer/payee) | ~ | F (merchant) | NV | NV | ~ |
| Contraparte CPF/CNPJ | ~ | F (bruto) | NV | ~ | NV | NV | ~ | ~ |
| txid/endToEndId Pix | NV | NV | NV | NV | NV | NV | NV | NV |
| Cartão/fatura | F | F | F (fora Starter) | F parcial | F | F | NV | F |
| Investimentos | F | F | F | — | F | NV | NV | F |
| Crédito/empréstimos | F | F | NV | — | — | NV | NV | F |
| Histórico | até 365 dias F | ~12 meses F | NV | até 12 sem garantia F | NV | NV | NV | 12 meses F |
| Categorização própria | F | F (IA) | NV na API | — (do banco) | F | NV | NV | F (Pro) |
| Frescor documentado | 1–3×/dia | ~3h + saldo sob demanda | 4–8×/dia | snapshot, freq. NV | NV | NV | 3 rotinas/dia | 8–24h |
| Webhook transação | F | F assinado | F | F assinado, sem retry | toque sem valor | NV | NV | F |

Leitura [I]: para casar parcela × Pix, o trio decisivo é documento da
contraparte + data/hora + valor. Malvo e Polp lideram; Openi lidera frescor
mas não confirma documento; RPG confirma documento mas só entrega data e
snapshot sem frequência. Ninguém entrega txid — baixa determinística só com
cobrança gerada no sistema (PSP/Pagamentos) ou conta de recebimento própria.

### 6.2 Custo mensal por nº de conexões (1 conexão = 1 loja × 1 banco)
Calculado dos preços públicos citados nas fichas, consulta 16/12/2026.

| Fornecedor | 1 | 5 | 24 | 52 | 100 |
|---|---|---|---|---|---|
| Malvo Business (máx. R$ 230,00; R$ 4,00/consent.) | 230,00 | 230,00 | 230,00 | 230,00 | 400,00 |
| RPG Connecta (R$ 9,99/conexão; teto 20) | 9,99 | 49,95 | 239,76* | 519,48* | 999,00* |
| Openi Starter (+R$ 5,00/extra) | 279,90 | 279,90 | 374,90 | 514,90 | 754,90 |
| Openi Professional (50 incl., +R$ 4,00) | 629,90 | 629,90 | 629,90 | 637,90 | 829,90 |
| Banco MCP Enterprise (10/ciclo, +R$ 9,90) | 199,90 | 199,90 | 338,50 | 615,70 | 1.090,90 |
| Polp (plano + por consentimento) | NV | NV | NV | NV | NV |
| TecnoSpeed / Xkey | NV | NV | NV | NV | NV |
| Pluggy Dados (até 500 conexões) | 2.500,00 | 2.500,00 | 2.500,00 | 2.500,00 | 2.500,00 |
| Belvo Launch (conflitante, elegibilidade duvidosa) | 1.500,00 ou US$ 1.000 | idem | idem | idem | idem |

\* Acima do teto documentado de 20 conexões/ambiente — hipotético, exige
negociação não documentada. Excedentes por requisição (Pluggy), setup
(TecnoSpeed [NV]) e auditoria RC 21/2026 [NV] não estão incluídos.

Contra as receitas: em 5 lojas fundadoras (5 × R$ 99,00 = R$ 495,00/mês),
Malvo/Openi/Banco MCP consomem 40–57% da mensalidade bruta antes de suporte
— conciliação precisa ser add-on ou item Private. Em 24 lojas Private
(renovação 24 × R$ 497,00 = R$ 11.928,00/mês), qualquer revendedor da tabela
custa menos de 3% da renovação [I, conta sobre preços publicados].

---

## 7. Pontuação ponderada (0–100)

Pesos: custo/escala 20 · dados p/ conciliação 20 · frescor/eventos 10 ·
jornada/multi-cliente 10 · regulatório/LGPD 15 · maturidade/risco 10 ·
integração 10 · saída 5. Nota é julgamento [I] sobre a evidência das fichas;
preço desconhecido penaliza custo, parceiro regulado não nomeado penaliza
regulatório, promessa sem doc não pontua como fato.

| Fornecedor | Custo /20 | Dados /20 | Frescor /10 | Jornada /10 | Reg. /15 | Matur. /10 | Integ. /10 | Saída /5 | Total |
|---|---|---|---|---|---|---|---|---|---|
| **Malvo** | 17 | 18 | 7 | 8 | 8 | 5 | 9 | 4 | **76** |
| **Polp** | 8 | 17 | 8 | 8 | 11 | 6 | 8 | 3 | **69** |
| **Openi** | 12 | 13 | 9 | 9 | 8 | 7 | 8 | 3 | **68** |
| **RPG Connecta** | 18 | 14 | 4 | 6 | 5 | 3 | 7 | 4 | **61** |
| **Banco MCP** | 13 | 12 | 5 | 8 | 9 | 5 | 6 | 3 | **61** |
| **TecnoSpeed** | 7 | 12 | 5 | 8 | 9 | 8 | 7 | 2 | **58** |
| **Xkey SAX** | 5 | 14 | 6 | 7 | 5 | 5 | 6 | 2 | **50** |
| Pluggy (baseline C) | 4 | 18 | 7 | 9 | 14 | 10 | 10 | 4 | 76 |
| Belvo (baseline C) | 5 | 14 | 7 | 7 | 13 | 9 | 8 | 3 | 66 |

Justificativas curtas: Malvo perde em regulatório (parceiro não nomeado) e
maturidade (empresa jovem, preço instável), ganha em dado de contraparte e
custo em escala. Polp só não lidera porque o preço é caixa-preta. Openi
ganha frescor/jornada e perde em documento da contraparte [NV]. RPG ganha
preço e perde escala, frescor, regulatório e maturidade. Banco MCP ganha
white-label e Pluggy nomeada, perde dado de contraparte e rate limit.
TecnoSpeed/Xkey são penalizados por preço e campos [NV], não por evidência
negativa — cotação pode movê-los várias posições.

---

## 8. Promessas vs. evidência e red flags

- **"Tempo real"**: nenhum revendedor documenta tempo real de extrato.
  Documentado é sync de horas (Polp ~3h, Openi 4–8×/dia, Malvo 1–3×/dia,
  Pluggy 8–24h) ou snapshot sem frequência (RPG). Marketing de terceiro
  dizendo "real-time" não se sustenta nas docs [F/I].
- **Cobertura de bancos**: números de catálogo (Malvo 347 conectores BR,
  Banco MCP "+800 instituições" × "mais de 100" no próprio FAQ [F]) contam
  conectores, não bancos PJ úteis para loja de crediário. Cobertura PJ real
  por instituição é [NV] em todos — testar com os bancos das lojas-alvo.
- **Contraparte garantida**: é sempre condicional ao banco de origem
  [F em Malvo/Polp/RPG/Pluggy]. Depósito Pix pequeno pode vir sem documento
  (Malvo documenta corte de R$ 2.000,00 para depósitos [F]).
- **Preço que muda**: Malvo trocou de modelo 3 vezes em meses [F]; Polp
  cobra pela tabela vigente sem trava [F]; RPG contradiz se já cobra [F];
  Openi tem preço diferente por canal [F]; Belvo publica dois pisos
  incompatíveis [F]. Trava de preço por escrito é item de negociação, não
  detalhe.
- **Parceiro regulado anônimo**: Malvo, Openi, RPG e Xkey não nomeiam a
  instituição integradora nos documentos públicos [F ausência]. Sem isso
  não há como validar RC 21/2026 — é o red flag transversal do benchmark.
- **Consentimento desproporcional** (RPG pede cadastro/investimento que a
  API não devolve [F]) e **mistura com credential-sharing** (Banco MCP fora
  do Open Finance [F]) são riscos de LGPD/confiança para vender a lojista.
- **Empresa pequena**: Polp ~13 meses, Malvo termos de 09/2026, RPG
  unipessoal [F/I]. Sem SLA ou com SLA novo, o plano B (OFX/CSV + motor
  próprio, seção 8 do estudo) continua obrigatório.

---

## 9. Recomendação de piloto

Ordem sugerida, sem contato feito nesta etapa:

1. **Malvo** — sandbox PJ + perguntas escritas (seção 10). Se responder
   parceiro regulado/RC 21 e travar preço, piloto com 1 conexão real
   consentida medindo: % de Pix com documento da contraparte, latência
   crédito→webhook, taxa de casamento do motor.
2. **Polp** — cotação escrita para 24/52/100 consentimentos com trava de
   preço e resposta sobre substabelecimento multi-loja. Se o preço fechar
   perto do relato [NV], disputa o 1º lugar pelo SLA e pela Celcoin nomeada.
3. **Openi** — se frescor for o diferencial vendido (baixa no mesmo dia),
   condicionado a confirmar documento da contraparte em sandbox/trial.
4. **TecnoSpeed** cotada em paralelo como alternativa madura de ERP;
   **RPG** apenas piloto descartável ≤20 lojas se nomear o provedor.

Critério de parada (mesmo do estudo, seção 8): casamento automático/1-toque
abaixo de ~70% dos créditos Pix, qualquer baixa errada sem alerta, documento
da contraparte ausente na maioria dos Pix das lojas-alvo, ou resposta
regulatória evasiva — não vira recurso pago; volta para OFX/CSV assistido.

Arquitetura continua a da seção 11.5 do estudo: serviço central de
conciliação na VPS existente, credenciais cifradas por loja, adaptador por
fornecedor, instâncias isoladas recebendo só sugestões de baixa. Espelhar
todo o histórico no Prazo Certo desde o dia 1 (saída/portabilidade fracas
em todos).

---

## 10. Perguntas prontas para os finalistas

Enviar por escrito; resposta vaga em 1–3 elimina o fornecedor [I].

1. Quem é a instituição integradora/receptora (nome e CNPJ) e quem aparece
   como entidade parceira no consentimento da loja? Como vocês se enquadram
   na Resolução Conjunta 21/2026, incluindo atestado anual de auditor
   registrado na CVM — do fornecedor e do Prazo Certo?
2. O modelo "Prazo Certo contrata, lojas clientes conectam a conta PJ delas
   e veem a conciliação dentro do Prazo Certo" está expressamente permitido
   em contrato? Há vedação de repasse/substabelecimento que nos atinja?
3. Preço fechado para 5/24/52/100 consentimentos ativos, definição exata de
   consentimento faturável, setup, excedentes e trava de reajuste por
   12/24 meses?
4. Em conta PJ dos bancos X/Y/Z (listar os das lojas-alvo): a transação Pix
   recebida traz nome e CPF/CNPJ do pagador? Traz txid ou endToEndId?
   Qual o percentual real de Pix com documento da contraparte?
5. Frequência real de atualização por plano, latência típica
   crédito→disponível na API/webhook, sync manual e limites da cota do
   Open Finance por consentimento?
6. Webhook assinado, retry, idempotência, reenvio manual e garantia de
   entrega? Rate limits por chave/plano?
7. Consentimento: prazo, renovação, revogação pela loja dentro do Prazo
   Certo, white-label/domínio e textos obrigatórios da jornada?
8. LGPD: papéis controlador/operador, DPA, subprocessadores com país,
   retenção e exclusão, prazo de notificação de incidente?
9. SLA numérico, status page, suporte (canal e tempo), clientes de
   referência em ERP/SaaS multi-cliente?
10. Saída: exportação completa do histórico, o que acontece com
    consentimentos e dados no cancelamento, prazo de eliminação?

---

## 11. Fontes principais (consulta em 16/12/2026)

- Malvo: https://docs.malvo.io/changelog/api/ ·
  https://docs.malvo.io/concepts/open-finance/ · https://docs.malvo.io/sandbox/ ·
  https://malvo.io/legal/2026-09-03/terms.txt · https://malvo.io/privacy
- Polp: https://polp.com.br/termos · https://polp.com.br/privacidade ·
  https://polp.com.br/docs/open-finance/termos ·
  https://polp.com.br/docs/open-finance/accounts/transactions ·
  https://polp.com.br/dpa · https://polp.com.br/subprocessadores ·
  https://polp.com.br/sla
- Openi: https://openi4devs.com.br/en/open-finance ·
  https://openi4devs.com.br/en/partners/heart ·
  https://openi.com.br/politicas/termos · https://openi.com.br/parceiros/consultor-app
- RPG Connecta: https://www.rpgcapital.com.br/developers/connecta-docs/pt ·
  https://www.rpgcapital.com.br/termos/connecta · https://www.rpgcapital.com.br/termos
- Banco MCP: https://banco.mcp.ai/ (planos, termos, privacidade, guias)
- TecnoSpeed: https://tecnospeed.com.br/en/plugbank/open-finance-api/ ·
  https://blog.tecnospeed.com.br/como-migrar-do-extrato-ofx-para-open-finance/
- Xkey: https://www.xkeysti.com.br/wiki/xkey-chamados-api-open-finance/
- Pluggy: https://www.pluggy.ai/precos ·
  https://mcp.pluggy.ai/en/docs/products/transactions ·
  https://docs.pluggy.ai/pt/docs/guides/meu-pluggy-personal-use
- Belvo: https://belvo.com/pt-br/planos-precos · https://belvo.com/plans-and-pricing/
- Klavi/Quanto/Celcoin/Catalisa/Cumbuca/Iniciador/Lina: https://klavi.ai/ ·
  https://developers.celcoin.com.br/ · https://docs.catalisa.app/blocks/open-finance/ ·
  https://www.cumbuca.com/en · https://iniciador.com.br/ · https://linaopenx.com.br/
- Regulatório: https://normativos.bcb.gov.br/Lists/Normativos/Attachments/51028/Res_Conj_0001_v10_L.pdf ·
  https://openfinancebrasil.org.br/criterios-de-participacao/
- Evidência downstream: https://www.agente-pro.com/termos-e-condicoes-gerais-de-uso/
