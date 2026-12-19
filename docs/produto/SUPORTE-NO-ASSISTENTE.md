# Suporte dentro do assistente — estrutura e custo (19/12/2026)

## Ideia
O assistente de WhatsApp é também o suporte nível 1: ele conhece o manual inteiro, o contexto da conta do dono e resolve na conversa. Fabio só recebe o que o assistente não resolve, já com resumo e diagnóstico.

## O que ele precisa saber (base de conhecimento)
1. **Manual do sistema** — cada tela e função em linguagem de dono, não de programador (base: playbook já existente).
2. **Manual do assistente** — comandos que ele entende, exemplos, limites.
3. **Boas práticas de cobrança** — régua, tom, horários, o que nunca fazer.
4. **Dicas de uso e erros comuns** — "devedor não aparece", "Pix não caiu", "esqueci a senha", cada um com passo a passo curto.
5. **Políticas** — horário de suporte humano, backup, exportação, cancelamento, LGPD.
Formato: documentos curtos e versionados no repo; o assistente busca o trecho certo (RAG) em vez de decorar tudo no prompt. Atualizou o manual, atualizou o suporte.

## Ferramentas que ele pode usar (com confirmação quando escreve)
- Consultar a conta: plano, último backup, sessão WhatsApp, mensagens restantes do pacote.
- Diagnosticar: por que o relatório não chegou, por que a cobrança não gerou, saldo de um devedor.
- Guiar passo a passo com texto numerado e conferir se deu certo ("responde 1 se apareceu").
- Abrir chamado pro Fabio com resumo: quem, problema, o que já tentou, urgência.

## Fluxo de suporte
1. Dono pergunta no WhatsApp → assistente responde com manual + contexto da conta.
2. Não resolveu em 2 tentativas ou é dinheiro/dado sensível → escala pro Fabio com resumo pronto, sem o dono repetir tudo.
3. Fora do horário humano: assistente resolve o básico e agenda o resto pro próximo horário, avisando o prazo.
4. Toda conversa de suporte vira registro: se a mesma dúvida repetir 3x, vira item novo no manual/FAQ ou correção de tela.

## Custo mensurado (preços conferidos em 19/12/2026; câmbio de planejamento R$ 5,68/US$)
Premissa por mensagem com IA: ~3.100 tokens de entrada (instrução curta + trecho do manual via busca + histórico resumido + pergunta) e 400 tokens de saída. Comando determinístico (relatório, saldo, cobrança gerada) não chama modelo: custo de IA zero.

| Rota | Preço por 1M tokens (entrada/saída) | Por mensagem | Cliente com 300 msgs/mês | 50 clientes × 300 msgs |
|---|---|---|---|---|
| gpt-oss-120b via DeepInfra | US$ 0,037 / US$ 0,17 | ~R$ 0,001 | ~R$ 0,31/mês | ~R$ 15,56/mês |
| gpt-oss-20b via DeepInfra | US$ 0,03 / US$ 0,14 | ~R$ 0,0008 | ~R$ 0,25/mês | ~R$ 12,69/mês |

- Mesmo se a saída estourar pra 2.000 tokens (raciocínio longo), o 120b fica em ~R$ 0,77/cliente/mês a 300 mensagens. Travar raciocínio no nível baixo e teto de saída por resposta mantém isso sob controle — nunca conta aberta, teto por cliente.
- Conclusão que muda a prioridade: descer do 120b pro 20b economiza ~R$ 0,06/cliente/mês. Não vale perder qualidade por isso. O custo que importa é o tempo do Fabio e o erro que gera chamado, não o token.
- LLM local na VPS não fecha nessa escala: qualquer GPU/servidor dedicado custa ordens de magnitude acima de ~R$ 16/mês de API pra 50 clientes, e ainda compete por memória com o OpenWA. Local só reavaliar com volume muito maior ou exigência de privacidade que o cliente pague.
- WhatsApp: dentro do pacote de mensagens do add-on; suporte consome da franquia do cliente.
- Humano: meta < 1h/semana por cliente no mês 1, caindo pra < 15min com manual e assistente treinados. Medir por cliente desde o primeiro.
- Custo real do suporte = tempo do Fabio. Cada dúvida que o assistente resolve é margem protegida.

## Unsloth / fine-tuning (decisão do Fabio, 19/12/2026)
- Não treinar agora: sem conversa real, fine-tuning otimiza no escuro. Lançar com prompt curto + manual via busca + ferramentas, registrando toda conversa de suporte e comando (com consentimento e sem dado sensível desnecessário).
- Gatilho pra treinar: base revisada de conversas reais dos primeiros clientes + um conjunto de avaliação fixo (perguntas reais com resposta certa) pra provar que o modelo treinado ficou melhor que o base antes de trocar.
- Alvo do treino é o **gpt-oss-20b** via QLoRA no Unsloth (~14 GB de VRAM, cabe em GPU de consumo/Colab); o 120b pede ~65 GB e não é o caminho. Objetivo do treino é consistência — tom, formato dos comandos, limites, quando escalar — não economia de token, que já é irrelevante.
- Antes de adotar, resolver onde o modelo treinado roda: provedor de API nem sempre hospeda adapter próprio barato; se exigir GPU dedicada, comparar o custo fixo contra os ~R$ 16/mês da API base. Só troca se a qualidade medida pagar a diferença.

## Mitigação que isso traz
- Suporte 24h no básico sem contratar ninguém.
- Onboarding guiado na conversa reduz desistência na migração do caderno.
- Registro de dúvidas vira roadmap: o que o cliente pergunta é o que o produto precisa melhorar.
- Risco: assistente responder errado com confiança. Mitigação: só responde do manual, diz "não sei, vou chamar o Fabio" quando não encontra, e nunca inventa número — dado vem da API.
