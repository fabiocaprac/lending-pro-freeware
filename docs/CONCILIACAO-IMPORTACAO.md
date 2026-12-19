# Conciliação bancária por importação (OFX/CSV) — Fase 1

Decisão do Fabio em 16/12/2026 às 19:27: **importação primeiro, revendedor
Open Finance depois.** Nada foi contratado com Malvo/Polp/Pluggy; o motor
foi construído com fonte plugável para receber Open Finance ou webhook de
PSP depois, sem trocar o casamento com as parcelas. Contexto e contas em
[ESTUDO-CASO-PLUGGY-CONCILIACAO.md](ESTUDO-CASO-PLUGGY-CONCILIACAO.md) e
[BENCHMARK-REVENDEDORES-OPEN-FINANCE.md](BENCHMARK-REVENDEDORES-OPEN-FINANCE.md).

## Como a loja usa

1. No banco, exportar o extrato do período em **OFX** (preferido) ou **CSV**.
2. No Prazo Certo, abrir **Conciliação** e selecionar o arquivo.
3. Conferir a prévia (formato, créditos, débitos). Em CSV com colunas não
   reconhecidas, indicar qual coluna é data, valor, descrição e pagador.
4. **Importar e gerar sugestões.** Nada é baixado nessa etapa.
5. Em **Sugestões de baixa**, conferir cliente/parcela/valor e tocar
   **Confirmar baixa** — ou **Rejeitar** se estiver errado (a sugestão
   rejeitada não volta).
6. Créditos sem casamento ficam em **Créditos sem casamento**: escolher a
   parcela manualmente ou **Ignorar crédito** (outro recebimento).
7. O **Histórico de importações** mostra arquivo, período, novos e
   duplicados. Reimportar o mesmo extrato não duplica nada.

A baixa confirmada é um pagamento normal do sistema: aparece em
Pagamentos, gera recibo, aloca na parcela confirmada (sobra vai para as
parcelas mais antigas do contrato) e fica auditada com origem
"conciliação importação", crédito, pagador e txid quando houver.

## Como o casamento funciona

Para cada crédito, o motor pontua as parcelas em aberto:

| Sinal | Força |
|---|---|
| `txid` do Pix (`PC{contrato}P{parcela}`, Fase 0) no extrato | mais forte |
| Valor exato do saldo da parcela | forte |
| Nome do pagador igual ao cliente | forte |
| Data perto do vencimento | apoio |
| Valor menor que o saldo | parcial provável, revisar |

Níveis exibidos: **Casamento exato**, **Provável** e **Revisar
manualmente** (inclui ambiguidade: duas parcelas parecidas). Mesmo o
"exato" exige confirmação humana — não existe baixa automática nesta fase.

A tela mostra a **taxa de casamento** (créditos conciliados ou com
sugestão sobre o total importado). Critério de parada do piloto: abaixo
de ~70% de casamento, ou qualquer baixa errada sem alerta, o recurso não
vira item pago e volta para revisão assistida.

## Formatos aceitos

- **OFX** 1.x (SGML) e 2.x (XML): `STMTTRN` com data, valor, FITID,
  nome do pagador e memo. Débitos entram no histórico, mas não baixam
  parcela.
- **CSV** com delimitador `;`, `,`, tab ou `|`; cabeçalhos em português
  ou inglês (Data/Descrição/Valor/Pagador/Identificador e sinônimos);
  valores `1.234,56` ou `1,234.56`; datas `dd/mm/aaaa` ou ISO; colunas
  separadas de crédito/débito; linhas de título antes do cabeçalho.
  Sem reconhecimento automático, a tela pede o mapeamento das colunas.
- Deduplicação por identificador do banco quando existe; sem
  identificador, por hash de data+valor+descrição+pagador+ocorrência no
  arquivo (dois Pix idênticos no mesmo extrato continuam sendo dois).

## Limites honestos

- Formatos reais de cada banco não foram testados um a um: OFX/CSV fora
  do padrão podem precisar do mapeamento manual ou de ajuste no parser.
- Pagador e `txid` nem sempre vêm no extrato; sem eles, o casamento
  depende de valor + data e cai mais em "revisar manualmente".
- Pagamento em dinheiro no balcão continua manual: "sem crédito no
  banco" nunca significa "não pagou".
- Extrato parcial sobreposto sem identificador do banco pode duplicar
  um crédito idêntico a outro já importado; a fila mostra o duplicado
  para rejeitar/ignorar, e nenhuma baixa acontece sem confirmação.
- A loja precisa exportar e subir o arquivo: não é tempo real. Open
  Finance (revendedor) ou Pix dinâmico via PSP são as rotas futuras
  para automatizar a fonte, reusando este mesmo motor.

## Demonstração

No modo demonstração, a tela de Conciliação oferece **Extrato de
exemplo (OFX/CSV)**: arquivo fictício gerado a partir das parcelas em
aberto da demonstração, com um crédito sem cadastro e um débito de
propósito, para testar importar → sugerir → confirmar sem dado real.
