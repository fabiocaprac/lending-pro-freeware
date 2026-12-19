# Jurema App — modelo de negócio e sociedade com Cabelim

> Documento de trabalho criado em 19/12/2026, na branch `jurema-app`.
> Contexto: o Blow Poker Clube não vai reabrir e era a renda principal do Fabio.
> Esta branch é a versão do Prazo Certo preparada para ser vendida com o nome
> **Jurema App** e com Everardo Castelo ("Cabelim") como sócio divulgador.
> Nada aqui foi apresentado ao Cabelim ainda; percentuais são proposta do Fabio
> a validar, não acordo fechado.

## 1. Por que "Jurema"

- "Jurema" é gíria de Fortaleza para **juros** — o nome fala a língua de quem
  vive de capital na rua, crediário e cobrança, sem precisar explicar.
- É curto, memorável e tem identidade local forte; fora do Ceará vira nome
  próprio com história, o que ajuda a marca a viajar com os contatos do Cabelim.
- Risco a administrar: o nome não pode posicionar o produto como ferramenta de
  agiotagem. O posicionamento continua sendo **livro-caixa e gestão de carteira
  de crediário**: organização, cobrança respeitosa, recibo, conciliação Pix e
  controle de quem deve o quê. Nome de rua, operação legal.
- **Direção de marca (Fabio, 19/12/2026)**: o Jurema precisa ser um app
  destaque, fora da curva — referência de ambição é o Nubank: brand forte,
  identidade visual única, sofisticada e minimalista. Não é troca de logo em
  cima do Prazo Certo; a experiência e a apresentação precisam parecer produto
  premium desde o primeiro contato.

## 2. O que muda em relação ao Prazo Certo

| | Prazo Certo | Jurema App |
|---|---|---|
| Nome/posicionamento | Institucional, lojas de crediário | Nome de rua, donos de capital e operações de cobrança |
| Canal de venda | Rede do Fabio, abordagem direta | Nome e contatos do Cabelim em todo o Brasil + rede do Fabio |
| Produto | Mesmo núcleo (Fase 0 WhatsApp copiar-e-colar + Pix, Fase 1 conciliação por importação) | Mesmo núcleo, marca e textos trocados |
| Preço | Implantação fundadora R$ 697,00 (50/50) + R$ 99,00/mês; oferta privada high-ticket sem preço aberto | Mesma tabela como ponto de partida; preço final a fechar com o Cabelim |

A branch `jurema-app` nasce do `main` atual (Fase 0 + Fase 1 prontas) e é onde
entram: troca de nome/marca na interface, landing, demo, textos de cobrança e
material de venda. O `main` continua sendo o Prazo Certo; correções de núcleo
são portadas entre as branches.

## 3. Papéis na sociedade

**Fabio — produto e operação**
- Produto, tecnologia, implantação, migração do caderno/planilha, treinamento
  e suporte.
- Financeiro da operação: cobrança das mensalidades, custos, repasse mensal.
- Dono do código, da marca Jurema App e da base de clientes.

**Cabelim — sócio divulgador**
- Nome e reputação: o produto é apresentado e vendido com a cara dele.
- Contatos em todo o Brasil: abertura de portas e indicação de donos de
  operação (capital na rua, crediário, cobrança).
- Presença nas vendas grandes (oferta privada) quando o nome dele fecha a porta.

## 4. Remuneração proposta: 33% do lucro líquido

Proposta do Fabio: **Cabelim recebe 33% do lucro líquido** da operação Jurema App.

Para isso não virar briga depois, "lucro líquido" precisa estar definido por
escrito antes da primeira venda:

```
Lucro líquido = receita bruta recebida (implantações + mensalidades + add-ons)
              − impostos e taxas de recebimento
              − infraestrutura (servidor, domínio, APIs, WhatsApp)
              − custos diretos de implantação/suporte terceirizados
              − reembolsos e inadimplência de clientes
```

Pontos a fechar com ele, na ordem:

1. **Escopo dos 33%**: sobre toda a operação Jurema ou só sobre clientes que ele
   trouxer? Recomendação: sobre clientes originados por ele (nome/contato dele)
   + um percentual menor, ou zero, sobre clientes da rede do Fabio. Se for sobre
   tudo, ele precisa ter meta de divulgação (item 3).
2. **Trabalho do Fabio**: o suporte/implantação do Fabio entra como custo antes
   do lucro (pró-labore operacional) ou ele só ganha nos 67%? Sem isso, o Fabio
   trabalha de graça e ainda divide o resultado.
3. **Marco/vesting**: os 33% valem enquanto ele divulgar de verdade. Sugestão:
   percentual cheio após os primeiros X clientes pagantes trazidos por ele;
   antes disso, percentual de indicação. Se parar de divulgar por Y meses, o
   percentual dos clientes novos cai ou zera — os clientes já trazidos seguem
   pagando a parte dele por um período definido.
4. **O app que ele usa (correção do Fabio, 19/12/2026)**: o Cabelim pagou
   **R$ 16.000,00** pelo uso de uma aplicação, mas **ele não divulga esse app
   nem ganha vendendo ele** — ele é só um cliente: um agiota que usa o sistema
   para gerenciar a carteira de clientes dele. Isso muda a leitura anterior
   (que supunha que ele promovia o próprio app): não há bandeira concorrente.
   Pelo contrário, ele é a prova viva do mercado — um operador forte pagou
   R$ 16 mil para gerenciar a carteira, o que valida preço alto para esse
   público. E abre o caminho original: Cabelim como sócio divulgador do Jurema
   para outros operadores da rede dele, ganhando 33% do lucro líquido sem
   precisar abandonar o sistema que ele já usa. Perguntas que valem ouro na
   conversa com ele: o que o sistema atual faz bem/mal, quanto custa manter,
   o que ele sente falta — é o roteiro de descoberta do que o Jurema precisa
   ter para operadores como ele. **Decisão do Fabio (19/12/2026)**: no Jurema,
   o Cabelim será sócio e divulgador independentemente de continuar usando o
   app que ele pagou ou de passar a usar o Jurema — o uso pessoal dele não é
   condição da sociedade. Ele ainda não detalhou nenhum outro projeto para o
   Fabio.
5. **Saída**: se a sociedade acabar, código, marca e clientes ficam com o Fabio;
   o Cabelim recebe a parte dele dos clientes que trouxe por um período de
   transição definido (ex.: 6 meses) e depois encerra.
6. **Nada de cessão**: participação no lucro não é participação no código nem na
   empresa, salvo acordo escrito diferente no futuro.

## 5. Simulação rápida (hipótese, não promessa)

Com a tabela atual (implantação R$ 697,00 + R$ 99,00/mês por loja):

- **10 lojas pagantes**: R$ 6.970,00 de implantações + R$ 990,00/mês recorrente.
- **30 lojas pagantes**: R$ 20.910,00 de implantações + R$ 2.970,00/mês.
- **Oferta privada**: 1 implantação high-ticket pode valer mais que meses de
  mensalidade — é onde o nome do Cabelim mais pesa.

O repasse de 33% incide sobre o lucro líquido depois dos custos da seção 4,
não sobre esses valores brutos. Custos reais (imposto, infra, WhatsApp) ainda
precisam ser fechados na planilha antes de apresentar número ao Cabelim.

## 6. Teste de realidade (real x visagem)

O Fabio não sabe ainda se os projetos do Cabelim são reais ou "visagem".
Critério combinado: projeto real tem **valor, prazo e primeira entrada**.
Para o Jurema, o marco concreto a pedir sem queimar a ponte:

1. Ele topa ser o nome do Jurema App e apresentar para os contatos dele?
2. Ele indica os primeiros 5 nomes (donos de operação) para abordagem conjunta?
3. Fechada a primeira venda vinda dele, o percentual combinado começa a valer.

Se ele não coloca nome, contato nem prazo na mesa, o Jurema segue como plano do
Fabio sem contar com o dinheiro dele no balanço.

## 7. Próximos passos nesta branch

1. Fabio aprova este modelo (principalmente seção 4, itens 1–3).
2. Troca de marca na interface/demo/landing: Prazo Certo → Jurema App.
3. Verificar disponibilidade: domínio, @ nas redes e busca de marca (INPI).
4. Material de apresentação de 1 página para o Cabelim (nome, produto, 33%,
   o que se espera dele, marco dos primeiros 5 nomes).
5. Conversa com o Cabelim; só depois disso, qualquer promessa pública com o
   nome dele.
