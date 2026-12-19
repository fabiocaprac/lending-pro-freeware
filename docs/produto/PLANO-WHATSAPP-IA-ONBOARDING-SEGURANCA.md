# Prazo Certo / Jurema — WhatsApp com IA, onboarding e segurança (19/12/2026)

## DECISÃO VIGENTE (19/12, fim da tarde — supersede as análises abaixo)
Desenho do Fabio, modelo Grana Smart: **um número oficial da marca Jurema** (dedicado, nunca o pessoal dele), que os donos salvam e com quem conversam como assistente — rodando no início via **OpenWA self-hosted** (API não oficial), com número aquecido, só opt-in, baixo volume, ritmo humano e zero disparo de marketing. Estado e histórico moram no banco do Jurema (identidade = telefone do dono), então trocar de número não perde o fluxo. Saída planejada: migrar **o mesmo número** pra API oficial da Meta quando o assistente virar receita. Risco honesto: banimento no não oficial é improvável nesse perfil, mas não zero, e cairia o número da marca pra todos — mitigação e contingência são obrigatórias, nunca vender como "sem risco".
Por baixo: **API + servidor MCP multi-tenant** (token por cliente, escopo só da carteira dele); qualquer IA consome. Deploy pra 10–50 clientes: multi-tenant (1 app, 1 banco, `tenant_id`), 1 sessão OpenWA, conversa com retenção curta de 30–90 dias + export/backup da carteira — detalhe em `DEPLOY-VPS-10-50-CLIENTES.md`.
As seções abaixo são o histórico da análise (inclusive a recomendação anterior "produto só na oficial"); onde conflitarem com esta caixa, vale esta caixa.

## Pra continuar o raciocínio (Fabio, quando voltar)
1. Preço do assistente: add-on fixo (ex.: R$ 49,00/mês) ou pacote de mensagens com margem? E entra no preço grande da rede do Cabelim ou é vendido à parte?
2. Número da marca: chip novo dedicado já agora pra começar o aquecimento, ou só quando houver primeiro cliente? (Aquecimento leva semanas — decidir cedo custa pouco.)
3. Primeiro protótipo na kabal: quais 5 comandos provam a experiência pro Cabelim — relatório do dia, vencimentos, saldo, gerar cobrança, cadastrar devedor?

## A ideia, estruturada
O dono não abre o sistema: ele **conversa com o sistema no WhatsApp**. Um número do Jurema que ele salva como contato e manda: "quem vence hoje?", "gera a cobrança do João", "relatório do dia", "cadastra a Maria, 500 em 5x". A IA entende, consulta a carteira dele, responde e só executa escrita/envio depois de ele confirmar. Isso elimina o atrito nº 1 desse público: aprender tela nova.

## Viabilidade — análise honesta

### 1. Canal WhatsApp: dois caminhos, um certo
- **API oficial (Meta Cloud API):** número dedicado do Jurema, dono conversa com o assistente; cobrança pro devedor sai por template aprovado ou pela janela de 24h. Custo por conversa baixo, zero risco de banimento, é o caminho vendável. Exige verificação de negócio na Meta (CNPJ ajuda; dá pra começar com BSP/revendedor).
- **Não oficial (OpenWA/UAZAPI no número do dono):** funciona hoje na kabal, mas número do cliente pode ser banido e a gente não pode vender risco pro cliente. Serve pra **protótipo interno** e demo, nunca como promessa comercial.
- **Decisão:** protótipo na kabal com OpenWA pra provar a experiência; produto vendido só na oficial.

### 2. IA de baixo custo: sim, e nem precisa ser IA em tudo
- 80% dos pedidos são previsíveis (relatório, vencimentos, gerar cobrança, saldo de cliente): **comando determinístico** resolve sem custo de modelo e sem alucinação.
- IA barata entra só pra entender linguagem natural e resumir: modelo pequeno via API custa centavos por conversa; teto por cliente configurável.
- **Regra de ouro:** IA nunca inventa número. Ela chama a função do sistema, o sistema responde com dado real, ela só formata. Escrita (baixa, cadastro, envio de cobrança) sempre com confirmação do dono: "Confirmo baixa de R$ 200 do João? Responde SIM."

### 3. Muse via Composio / MCP por cliente: não é o caminho
- Assinatura do Muse não é backend de produto: custo, limites e termos não fecham pra atender cliente final, e MCP por cliente é complexidade sem ganho.
- O desenho certo é o inverso: **o Jurema expõe uma API interna com chave por cliente** (escopo só da carteira dele), e o assistente de WhatsApp é um cliente dessa API. Se um dia quiser MCP, gera-se um MCP fino sobre a mesma API — um só, multi-tenant, não um por cliente.
- Composio segue útil pra ti operar (GitHub, Sheets), não dentro do produto.

### 4. Onboarding do devedor: prático e garantido
Cadastro em menos de 1 minuto, pelo celular do dono ou link pro próprio devedor preencher:
- **Obrigatório:** nome completo, CPF (com validação de dígito), WhatsApp, foto do documento (frente) e selfie.
- **Opcional conforme valor:** comprovante de endereço, referência, assinatura na tela (desenho) ou aceite digital com registro de data/IP.
- **Garantias de funcionamento:** validação na hora (CPF inválido não salva), foto com checagem de legibilidade, rascunho salvo se cair a internet, confirmação visual "cadastro completo ✓" com o que falta.
- **Onde guarda:** banco da instância do cliente + arquivos criptografados fora da pasta pública, acesso só com login e link temporário. Nunca em grupo de WhatsApp, nunca em planilha aberta.

### 5. Segurança como marca — o que dá pra prometer sem mentir
Ninguém honesto promete 100%. O que dá pra entregar e anunciar:
- **Criptografia** em trânsito (HTTPS) e em repouso no servidor; documentos criptografados com chave separada.
- **Backup diário** com cópia fora da VPS e teste de restauração — carteira não some se o servidor cair.
- **Acesso mínimo:** cada cliente só vê a própria carteira; login com senha forte + opção de código no WhatsApp; registro de quem acessou o quê.
- **LGPD:** finalidade clara, consentimento do devedor no cadastro, exclusão sob pedido, nada de vender dado.
- **Frase da marca (verdadeira):** "Sua carteira guardada com criptografia, backup diário e acesso só seu. Se o celular quebrar, sua carteira continua aqui."
- O que **não** prometer: "impossível hackear", "garantia total". Segurança vira prova (mostrar backup, mostrar log), não adjetivo.

## Ordem de implementação (com calma)
1. **Agora:** landing de apresentação pro Cabelim + kit Instagram (bio, posts) — vender a visão antes de codar. ✅ nesta entrega
2. **Protótipo WhatsApp na kabal** (OpenWA, número de teste): 5 comandos — vencimentos hoje, relatório do dia, saldo de cliente, gerar cobrança, cadastrar devedor. Só leitura + confirmação.
3. **Onboarding devedor** no sistema: CPF validado, foto documento + selfie, aceite digital, armazenamento criptografado.
4. **Camada de segurança vendável:** backup externo automático + tela "Sua carteira está protegida" mostrando último backup e acessos.
5. **API oficial WhatsApp** quando houver primeiro cliente pagante do assistente (add-on +R$ 49/mês já precificado).
6. IA linguagem natural só depois dos comandos determinísticos provados com cliente real.

## Riscos nomeados
- Banimento se vender no não oficial → não vender.
- IA alucinando valor → arquitetura acima impede.
- Documento vazando → criptografia + acesso mínimo + log; e nunca coletar mais do que precisa.
- Cabelim divulgar antes do produto sustentar → landing vende visão + demo atual, sem prometer o assistente como pronto.

## Refinamento do Fabio (19/12, tarde) — duas modalidades de WhatsApp + MCP
- O Jurema expõe **API + servidor MCP multi-tenant** (token por cliente, escopo só da carteira dele): qualquer IA consome — o nosso assistente de WhatsApp, o Muse do cliente, outra IA. Um MCP só, não um por cliente.
- **Modalidade A — Oficial gerenciada:** API oficial da Meta num número do Jurema; cliente custeia as conversas ou paga add-on maior e a gente gere tudo. Zero risco de banimento, cobrança pro devedor por template.
- **Modalidade B — Assistente pessoal (não oficial):** IA conversa **só com o próprio dono** (conversa consigo mesmo ou número dedicado dele), gerando relatório, lembrete e mensagem pronta pra ele copiar/enviar. Sem disparo pra devedor = risco muito menor, mas **não zero**: automação em número pessoal fere os termos do WhatsApp e banimento segue possível. Vender com esse aviso escrito e aceite do cliente; nunca prometer "sem risco".
- A sacada resolve o problema central: o valor está na conversa dono↔sistema, não no disparo. Disparo pro devedor continua copiar-e-colar (Fase 0) ou template oficial (Modalidade A).

## Sacada 3 (Fabio) — número oficial único + pacote de mensagens com margem
Modelo Grana Smart: um número oficial do Jurema, cada dono conversa com ele, relatório diário chega como contato salvo. Verificado 19/12/2026 (tabela Meta vigente desde 01/10/2026, Brasil): utility/serviço R$ 0,035/msg; marketing R$ 0,3217/msg; 1.000 msgs de serviço grátis/mês por número; janela de 24h decide formato, não gratuidade.
- Relatório diário: 30 msgs/mês = ~R$ 1,05 de custo por usuário.
- Pacote vendável: add-on assistente R$ 49/mês com 500 msgs inclusas (custo máximo ~R$ 17,50 se tudo cobrado; na prática menos pela franquia grátis compartilhada no início) — margem saudável e previsível.
- Cobrança pro devedor por template utility (lembrete de vencimento é transacional), nunca marketing.
- Decisão do Fabio: preço do pacote, franquia inclusa e excedente por mensagem.

## Opção 3 oficial x não oficial (análise pedida pelo Fabio, 19/12)
- Não oficial bem gerenciado (número aquecido, só donos opt-in, baixo volume, ritmo humano, sem marketing) reduz muito o risco, mas não elimina: banimento pode vir sem aviso e o número é ativo de marca — cliente salvou o contato, troca de número quebra confiança e hábito do relatório diário.
- Custo oficial é irrisório na escala (R$ 0,035/msg; relatório diário ~R$ 1,05/usuário/mês), menor que o custo de manter contingência não oficial (números reserva, aquecimento, monitoramento, suporte quando cai).
- Contingência desenhada de qualquer forma: identidade = telefone do dono, estado e histórico no banco do Jurema (nunca no WhatsApp); trocar de número não perde fluxo, só exige avisar e o cliente salvar o novo contato. OpenWA self-hosted na kabal serve; UAZAPI é o mesmo risco com mensalidade.
- Telegram: Bot API oficial, grátis e sem banimento — ótimo canal reserva/admin, péssimo canal principal porque o público vive no WhatsApp e devedor não está lá.
- Recomendação: protótipo não oficial na kabal → oficial assim que houver cliente pagante do assistente; Telegram como contingência silenciosa.

## Esclarecimento do Fabio (19/12) — número da marca, API não oficial
Opção 3 na versão dele: número oficial da Jurema (número da marca, dedicado, não o pessoal dele) rodando via API não oficial (OpenWA), clientes conversando com esse número como assistente, modelo Grana Smart. Risco concentrado: se banir, cai o número da marca pra todos de uma vez. Mitigações: número dedicado e aquecido, só opt-in, baixo volume, ritmo humano, contingência de troca sem perder estado. Saída planejada: o mesmo número pode migrar depois pra API oficial da Meta (perde o app comum, mantém o número que o cliente salvou).

## OpenWA como gateway do assistente (análise 19/12)
Sim: OpenWA é gateway REST + webhooks assinados + multi-sessão + até MCP próprio; já roda na kabal (coletor). Arquitetura: mensagem do dono → webhook OpenWA → serviço assistente (roteador de comandos + IA barata) → API do Jurema → resposta via send-text. Limites: sessão pode cair e pede reconexão; engine whatsapp-web.js = menor risco de ban, 300–500MB/sessão; Baileys = leve, mais detectável; sem templates oficiais; botões interativos não confiáveis no não oficial (usar texto numerado "responde 1/2"); primeira mensagem a contato novo pode cair. Pra dezenas/centenas de donos em texto e baixo volume, sobra. Fila de envio com ritmo humano e monitoramento de sessão são obrigatórios.

## Número (decisão do Fabio, 19/12)
Fabio já tem número WhatsApp Business há anos, com contatos e uso real — ativo aquecido, melhor que chip novo. Assunto encerrado por ele: risco se resolve com contingência (troca de chip), sem mais análise. Nem que use o pessoal.
