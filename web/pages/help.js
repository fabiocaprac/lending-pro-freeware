/**
 * Prazo Certo — Página de ajuda e manual
 * Perguntas frequentes / manual do usuário em acordeão interativo
 */
const HelpPage = {

    // Monta o guia com a moeda atual só quando a página é exibida. Este arquivo
    // carrega antes do app.js, então resolver a moeda na carga do script
    // referenciaria App antes de ele existir e impediria iniciar o HelpPage.
    get sections() {
        return [
        {
            icon: 'layout-dashboard',
            color: 'text-blue-500',
            title: 'Painel — Visão geral',
            content: `
                <p class="text-sm text-gray-600 dark:text-slate-400 mb-4">
                    O painel é a sua tela inicial. Ele mostra, em tempo real, a situação da sua carteira de contratos.
                </p>
                <div class="space-y-4">
                    <div>
                        <h5 class="font-semibold text-sm mb-2 text-gray-800 dark:text-white flex items-center gap-2">
                            <i data-lucide="bar-chart-2" class="w-4 h-4 text-blue-500"></i> Os 4 números principais
                        </h5>
                        <ul class="space-y-2 text-sm text-gray-600 dark:text-slate-400">
                            <li>• <strong>Capital ativo</strong> — Soma do principal de todos os contratos ativos (situação = ativo)</li>
                            <li>• <strong>Juros recebidos</strong> — Parte de juros já coberta pelos pagamentos registrados</li>
                            <li>• <strong>Inadimplência</strong> — Percentual de contratos marcados como "inadimplentes" sobre o total ativo</li>
                            <li>• <strong>Total de clientes</strong> — Quantidade de clientes cadastrados</li>
                        </ul>
                    </div>
                    <div>
                        <h5 class="font-semibold text-sm mb-2 text-gray-800 dark:text-white flex items-center gap-2">
                            <i data-lucide="calendar-check" class="w-4 h-4 text-amber-500"></i> Cobranças de hoje
                        </h5>
                        <p class="text-sm text-gray-600 dark:text-slate-400">
                            Lista de todas as parcelas que vencem hoje (pelo carnê de amortização).
                            Clique em um cliente para ir direto ao contrato e registrar o pagamento.
                        </p>
                        <div class="help-tip mt-2">
                            <strong>Dica:</strong> se o cliente não pagar, abra o contrato para lançar uma multa ou marcar como inadimplente.
                        </div>
                    </div>
                    <div>
                        <h5 class="font-semibold text-sm mb-2 text-gray-800 dark:text-white flex items-center gap-2">
                            <i data-lucide="trending-up" class="w-4 h-4 text-green-500"></i> Últimos pagamentos
                        </h5>
                        <p class="text-sm text-gray-600 dark:text-slate-400">
                            Os últimos 5 pagamentos registrados no sistema, com nome do cliente, data e valor.
                        </p>
                    </div>
                </div>
            `
        },
        {
            icon: 'users',
            color: 'text-purple-500',
            title: 'Clientes — Gestão da carteira',
            content: `
                <div class="space-y-4 text-sm text-gray-600 dark:text-slate-400">
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Cadastrar um cliente</h5>
                        <p>Clique em <strong>"Novo cliente"</strong> (botão azul no canto superior direito). Preencha:</p>
                        <ul class="mt-2 space-y-1 ml-4">
                            <li>• <strong>Nome / Sobrenome</strong> — obrigatório</li>
                            <li>• <strong>Endereço</strong> — opcional</li>
                            <li>• <strong>Telefone</strong> — opcional, mas recomendado para a cobrança</li>
                            <li>• <strong>Avaliação</strong> — de 1 a 5 estrelas (sua avaliação do cliente)</li>
                            <li>• <strong>Indicado por</strong> — se este cliente foi indicado por outro cliente já cadastrado (gera a comissão automaticamente)</li>
                        </ul>
                        <div class="help-tip mt-2">
                            <strong>Dica:</strong> o código do cliente é gerado no formato <code>PC-AAAA-NNN</code>.
                        </div>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Ficha completa do cliente</h5>
                        <p>Clique em qualquer cliente para abrir a ficha completa, com:</p>
                        <ul class="mt-2 space-y-1 ml-4">
                            <li>• <strong>Foto do cliente</strong> — tirada pela câmera ou escolhida de um arquivo</li>
                            <li>• <strong>Comprometimento de renda</strong> — relação entre as parcelas mensais e a renda mensal. Acima de 40% = risco alto (aparece em vermelho)</li>
                            <li>• <strong>Multas pendentes</strong> — valor total e quantidade de multas em aberto</li>
                            <li>• <strong>Histórico de contratos</strong> — todos os contratos do cliente, com o andamento de cada um</li>
                            <li>• <strong>Documentos</strong> — foto do documento, contratos etc.</li>
                            <li>• <strong>Assinatura digital</strong> — área para assinar com o dedo ou o mouse</li>
                        </ul>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Foto do cliente e do documento</h5>
                        <p>Dois botões permitem capturar as fotos:</p>
                        <ul class="mt-2 space-y-1 ml-4">
                            <li>• <strong>Ícone de câmera</strong> na foto do cliente → tira a foto pela câmera do computador</li>
                            <li>• <strong>"Foto do documento"</strong> em Documentos → fotografa o documento de identidade</li>
                            <li>• <strong>"Enviar arquivo"</strong> → importa qualquer arquivo do computador</li>
                        </ul>
                        <div class="help-tip mt-2">
                            <strong>Dica:</strong> se a câmera não abrir, permita o Prazo Certo em Ajustes do macOS, Privacidade e Segurança, Câmera.
                        </div>
                    </div>
                </div>
            `
        },
        {
            icon: 'banknote',
            color: 'text-green-500',
            title: 'Contratos — Criação e gestão',
            content: `
                <div class="space-y-4 text-sm text-gray-600 dark:text-slate-400">
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Criar um novo contrato</h5>
                        <p>Em <strong>Contratos → Novo contrato</strong> ou na ficha do cliente → Novo contrato. Campos:</p>
                        <ul class="mt-2 space-y-2 ml-4">
                            <li>• <strong>Principal (${UI.currencyCode()})</strong> — valor emprestado (o capital)</li>
                            <li>• <strong>Taxa de juros (%)</strong> — escolha se a taxa digitada é mensal ou do prazo todo; o contrato guarda a taxa do prazo todo</li>
                            <li>• <strong>Tipo de juros</strong>:
                                <ul class="ml-4 mt-1 space-y-1">
                                    <li>→ <strong>Taxa fixa</strong>: os juros são calculados uma única vez sobre o capital total. Parcelas iguais. <em>Ex.: ${UI.formatCurrency(10000)} a 3% ao mês × 6 meses = ${UI.formatCurrency(1800)} de juros → ${UI.formatCurrency(1966.67)}/mês</em></li>
                                    <li>→ <strong>Saldo decrescente</strong>: os juros são recalculados todo mês sobre o capital que falta. Parcelas que vão diminuindo.</li>
                                </ul>
                            </li>
                            <li>• <strong>Período da taxa</strong> (importante):
                                <ul class="ml-4 mt-1 space-y-1">
                                    <li>→ <strong>Por mês</strong> (padrão recomendado): você digita a taxa mensal (ex.: 3%). O sistema multiplica pelo prazo automaticamente.</li>
                                    <li>→ <strong>Total do prazo todo</strong>: você digita a taxa total de todo o prazo do contrato.</li>
                                </ul>
                            </li>
                            <li>• <strong>Prazo (meses)</strong> — duração do contrato (de 1 a 120 meses)</li>
                            <li>• <strong>Data de início</strong> — data inicial; os vencimentos são calculados automaticamente (mês+1, mês+2 etc.)</li>
                        </ul>
                        <div class="help-tip mt-2">
                            A <strong>prévia</strong> atualiza na hora enquanto você digita: valor da parcela, total de juros e total a receber.
                        </div>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Carnê / amortização</h5>
                        <p>Na tela de detalhe do contrato, a tabela mostra, para cada mês:</p>
                        <ul class="mt-2 space-y-1 ml-4">
                            <li>• <strong>Vencimento</strong> — data exata do vencimento</li>
                            <li>• <strong>Principal</strong> — parte do capital dentro da parcela</li>
                            <li>• <strong>Juros</strong> — parte de juros dentro da parcela</li>
                            <li>• <strong>Total do mês</strong> — valor total a pagar neste mês</li>
                            <li>• <strong>Saldo restante</strong> — capital que falta depois deste pagamento</li>
                            <li>• A linha <strong>"Hoje"</strong> (em laranja) marca o vencimento atual</li>
                        </ul>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Situações do contrato</h5>
                        <ul class="mt-2 space-y-1 ml-4">
                            <li>• <strong>Ativo</strong> — contrato em pagamento</li>
                            <li>• <strong>Quitado</strong> — pago por completo (automático quando o total pago ≥ total devido)</li>
                            <li>• <strong>Inadimplente</strong> — marcado manualmente como inadimplente (botão "Marcar inadimplente")</li>
                            <li>• <strong>Refinanciado</strong> — contrato encerrado por um refinanciamento</li>
                        </ul>
                    </div>
                </div>
            `
        },
        {
            icon: 'receipt',
            color: 'text-emerald-500',
            title: 'Pagamentos — Registro e recibos',
            content: `
                <div class="space-y-4 text-sm text-gray-600 dark:text-slate-400">
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Registrar um pagamento</h5>
                        <p>Na tela de detalhe do contrato (situação Ativo), clique no botão verde <strong>"Registrar"</strong>:</p>
                        <ul class="mt-2 space-y-1 ml-4">
                            <li>• <strong>Valor (${UI.currencyCode()})</strong> — valor recebido (não precisa ser igual ao da parcela)</li>
                            <li>• <strong>Data do pagamento</strong> — data real do pagamento (hoje, por padrão)</li>
                            <li>• <strong>Forma</strong> — Dinheiro / PIX / Transferência / Boleto / Cartão</li>
                            <li>• <strong>Observações</strong> — referência, número da transação etc.</li>
                        </ul>
                        <div class="help-tip mt-2">
                            Quando o total pago alcança o total devido (principal + juros), o contrato passa sozinho para a situação <strong>Quitado</strong>.
                        </div>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Pagamentos parciais</h5>
                        <p>Você pode registrar vários pagamentos parciais. O sistema abate cada valor primeiro na parcela em aberto mais antiga e atualiza a barra de progresso. O pagamento precisa ser maior que zero.</p>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Gerar o recibo em PDF</h5>
                        <p>No detalhe do contrato, cada pagamento tem um botão de recibo que gera um PDF profissional com:</p>
                        <ul class="mt-2 space-y-1 ml-4">
                            <li>• O logotipo da sua empresa (se configurado)</li>
                            <li>• Dados do cliente</li>
                            <li>• Detalhes do pagamento e número do recibo</li>
                            <li>• Assinatura e data</li>
                        </ul>
                        <p class="mt-2">O PDF abre automaticamente no visualizador do sistema. Os arquivos ficam em <code>~/Library/Application Support/PrazoCerto/pdfs/</code></p>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Página "Pagamentos"</h5>
                        <p>A página Pagamentos (menu da esquerda) mostra o histórico completo de todos os pagamentos de todos os contratos, com a opção de gerar o recibo de cada um.</p>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Conciliação bancária (importar extrato)</h5>
                        <p>Na página <strong>Conciliação</strong>, suba o extrato exportado do banco em <strong>OFX</strong> ou <strong>CSV</strong>. O sistema casa cada crédito com a parcela provável (valor, nome do pagador, data e txid do Pix quando o extrato traz) e mostra a sugestão com nível de confiança. <strong>Nada é baixado sozinho:</strong> você confere e toca em <em>Confirmar baixa</em>, ou rejeita. Créditos sem casamento ficam numa fila para escolher a parcela manualmente ou ignorar. Reimportar o mesmo extrato não duplica. Pagamento em dinheiro no balcão continua manual.</p>
                    </div>
                </div>
            `
        },
        {
            icon: 'refresh-cw',
            color: 'text-amber-500',
            title: 'Refinanciamento / Renovação do contrato',
            content: `
                <div class="space-y-4 text-sm text-gray-600 dark:text-slate-400">
                    <div class="p-4 bg-amber-50 dark:bg-amber-900/10 rounded-xl border border-amber-200 dark:border-amber-800/30">
                        <p class="font-semibold text-amber-700 dark:text-amber-400 mb-1">O que é refinanciar?</p>
                        <p>Refinanciar permite ao cliente pegar um <strong>novo contrato</strong> antes de quitar o antigo. O saldo restante do contrato antigo é <strong>somado automaticamente ao principal do novo</strong>.</p>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Como funciona — passo a passo</h5>
                        <ol class="space-y-3 ml-4">
                            <li>
                                <strong>1. Iniciar o refinanciamento</strong><br>
                                <span class="text-gray-500 dark:text-slate-400">Na ficha do cliente → clique em <em>"Refinanciar contrato"</em> (só aparece se houver contrato ativo)</span>
                            </li>
                            <li>
                                <strong>2. O saldo restante é calculado</strong><br>
                                <span class="text-gray-500 dark:text-slate-400">O sistema calcula sozinho: <code>Total devido - Total pago = Saldo restante</code>. Esse valor entra no novo principal.</span>
                            </li>
                            <li>
                                <strong>3. Definir o novo contrato</strong><br>
                                <span class="text-gray-500 dark:text-slate-400">
                                    • <strong>Novo capital</strong> — valor novo emprestado (sem o saldo rolado)<br>
                                    • <strong>Prazo, taxa e tipo</strong> — condições do novo contrato<br>
                                    • <strong>Data de início</strong> — data inicial do novo contrato
                                </span>
                            </li>
                            <li>
                                <strong>4. Criação automática</strong><br>
                                <span class="text-gray-500 dark:text-slate-400">
                                    • O contrato antigo passa para a situação <em>Refinanciado</em><br>
                                    • Um novo contrato é criado com principal: <code>Novo capital + Saldo restante</code><br>
                                    • O novo contrato mostra o valor rolado do contrato anterior
                                </span>
                            </li>
                        </ol>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Exemplo prático</h5>
                        <div class="bg-gray-50 dark:bg-slate-800/50 rounded-xl p-4 font-mono text-xs space-y-1">
                            <p>Contrato A: Principal ${UI.formatCurrency(10000)} | Total devido ${UI.formatCurrency(11800)}</p>
                            <p>Já pago: ${UI.formatCurrency(5000)}</p>
                            <p class="text-amber-600">Saldo restante: ${UI.formatCurrency(6800)}</p>
                            <p class="mt-2">Novo capital pedido: ${UI.formatCurrency(8000)}</p>
                            <p class="text-green-600 font-bold">Principal do novo contrato: ${UI.formatCurrency(8000)} + ${UI.formatCurrency(6800)} = ${UI.formatCurrency(14800)}</p>
                        </div>
                    </div>
                    <div class="help-tip">
                        O refinanciamento não tem volta. O contrato antigo continua no histórico do cliente com a situação "Refinanciado", para você poder rastrear.
                    </div>
                </div>
            `
        },
        {
            icon: 'alert-circle',
            color: 'text-orange-500',
            title: 'Multas — Atraso e encargos',
            content: `
                <div class="space-y-4 text-sm text-gray-600 dark:text-slate-400">
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Lançar uma multa</h5>
                        <p>Na ficha do cliente → seção "Multas" → botão <strong>"+ Lançar multa"</strong> (aparece se houver contrato ativo):</p>
                        <ul class="mt-2 space-y-1 ml-4">
                            <li>• <strong>Contrato</strong> — escolha o contrato da multa</li>
                            <li>• <strong>Valor</strong> — valor da multa na moeda selecionada</li>
                            <li>• <strong>Data</strong> — data da multa</li>
                            <li>• <strong>Motivo</strong> — Atraso / Parcela não paga / Encerramento antecipado / Outro</li>
                            <li>• <strong>Observações</strong> — detalhes adicionais</li>
                        </ul>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Gerenciar as multas</h5>
                        <p>Cada multa pode ser:</p>
                        <ul class="mt-2 space-y-1 ml-4">
                            <li>• <strong>Paga</strong> (botão verde) — marcada como paga</li>
                            <li>• <strong>Perdoada</strong> (botão cinza) — cancelada / abonada</li>
                        </ul>
                        <div class="help-tip mt-2">
                            O total de multas pendentes aparece na ficha do cliente e no resumo da ficha.
                        </div>
                    </div>
                    <div class="help-tip">
                        Atenção: as multas são cobranças separadas do contrato. Elas não mexem sozinhas no saldo do contrato e são controladas manualmente.
                    </div>
                </div>
            `
        },
        {
            icon: 'calendar',
            color: 'text-blue-400',
            title: 'Agenda de cobrança',
            content: `
                <div class="space-y-4 text-sm text-gray-600 dark:text-slate-400">
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Visão do calendário</h5>
                        <p>O calendário mostra todos os dias com vencimento. Os dias com cobrança têm um <strong>ponto laranja</strong> e mostram a quantidade de clientes ao passar o mouse.</p>
                        <ul class="mt-2 space-y-1 ml-4">
                            <li>• <strong>Hoje</strong> — círculo colorido (na cor do tema atual)</li>
                            <li>• <strong>Ponto laranja</strong> — dia com cobrança vencendo</li>
                            <li>• Clique em um dia → mostra a lista de clientes para cobrar naquele dia</li>
                        </ul>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Navegação</h5>
                        <p>Use as setas <strong>◄ ►</strong> para andar entre os meses. Clique em um cliente no detalhe do dia para ir direto ao contrato dele.</p>
                    </div>
                    <div class="help-tip">
                        <strong>Dica:</strong> o calendário se baseia nas parcelas do carnê ainda não pagas. Parcela quitada some da agenda, e pagamento parcial mostra só o valor que falta cobrar.
                    </div>
                </div>
            `
        },
        {
            icon: 'gift',
            color: 'text-amber-400',
            title: 'Comissões de indicação',
            content: `
                <div class="space-y-4 text-sm text-gray-600 dark:text-slate-400">
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Como funciona</h5>
                        <p>Quando um cliente já cadastrado (quem indicou) indica um cliente novo (o indicado) e esse indicado fecha um contrato, o sistema gera a comissão de quem indicou automaticamente.</p>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Configuração</h5>
                        <p>Em Ajustes → Juros padrão e comissão:</p>
                        <ul class="mt-2 space-y-1 ml-4">
                            <li>• <strong>% do principal</strong> — comissão calculada como percentual do capital do novo contrato</li>
                            <li>• <strong>Valor fixo</strong> — valor fixo por indicação, na moeda selecionada</li>
                        </ul>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Gerenciar as comissões</h5>
                        <p>A página "Comissões de indicação" (menu da esquerda) mostra todas as comissões com:</p>
                        <ul class="mt-2 space-y-1 ml-4">
                            <li>• Os nomes de quem indicou e do indicado</li>
                            <li>• O contrato e o valor da comissão</li>
                            <li>• Botão <strong>"Pagar"</strong> para marcar como paga</li>
                        </ul>
                    </div>
                    <div class="help-tip">
                        <strong>Dica:</strong> para ligar a indicação, selecione "Indicado por" ao cadastrar o cliente indicado.
                    </div>
                </div>
            `
        },
        {
            icon: 'settings',
            color: 'text-gray-500',
            title: 'Ajustes — Configuração e backup',
            content: `
                <div class="space-y-4 text-sm text-gray-600 dark:text-slate-400">
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Dados da empresa</h5>
                        <p>Cadastre o nome, o contato e o endereço da sua empresa. Essas informações aparecem em todos os PDFs (contratos e recibos). O <strong>logotipo</strong> aparece na barra lateral e nos PDFs.</p>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Valores padrão do contrato</h5>
                        <ul class="mt-1 space-y-1 ml-4">
                            <li>• <strong>Taxa de juros padrão</strong> — taxa já preenchida no formulário de novo contrato</li>
                            <li>• <strong>Tipo de juros</strong> — Fixa ou Saldo decrescente, já selecionado</li>
                            <li>• <strong>Tipo e taxa da comissão</strong> — configuração das comissões de indicação</li>
                        </ul>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Exportação para Excel</h5>
                        <p>Gera um arquivo <code>.xlsx</code> com 4 abas: Clientes, Contratos, Pagamentos e Comissões de indicação. O arquivo abre sozinho e fica salvo em <code>~/Library/Application Support/PrazoCerto/exports/</code></p>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Backup local</h5>
                        <p>Cria 3 arquivos em <code>~/Library/Application Support/PrazoCerto/backups/</code>:</p>
                        <ul class="mt-1 space-y-1 ml-4">
                            <li>• <code>.db</code> — cópia do banco de dados SQLite</li>
                            <li>• <code>.xlsx</code> — exportação completa para Excel</li>
                            <li>• <code>.json</code> — exportação bruta de todos os dados</li>
                        </ul>
                        <p class="mt-2">Use <strong>Restaurar</strong> para voltar a um backup local. Antes de trocar o banco do perfil atual, o app cria um backup de segurança novo.</p>
                        <div class="help-tip mt-2">
                            Um backup é criado automaticamente toda vez que o aplicativo fecha.
                        </div>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Google Drive (sincronização na nuvem)</h5>
                        <p>Para ativar a sincronização com o Google Drive:</p>
                        <ol class="mt-1 space-y-1 ml-4 list-decimal list-inside">
                            <li>Crie um projeto no <a href="https://console.cloud.google.com" class="text-blue-500 underline" onclick="App.api && App.api('open_url', 'https://console.cloud.google.com')">Google Cloud Console</a></li>
                            <li>Ative a API do Google Drive</li>
                            <li>Baixe o arquivo <code>credentials.json</code></li>
                            <li>Coloque o arquivo na pasta de dados (botão "Abrir pasta de dados")</li>
                            <li>Clique em "Sincronizar com o Drive" — uma janela de autorização vai abrir</li>
                        </ol>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Modo demonstração</h5>
                        <p>O aplicativo abre em um banco pessoal vazio. Use <strong>Testar demo</strong> na barra superior, à direita, para carregar dados fictícios por um tempo. Ao sair da demo, você volta ao banco pessoal, e ao reabrir o aplicativo ele sempre começa fora do modo demonstração.</p>
                    </div>
                </div>
            `
        },
        {
            icon: 'calculator',
            color: 'text-indigo-500',
            title: 'Calculadora flutuante',
            content: `
                <div class="space-y-4 text-sm text-gray-600 dark:text-slate-400">
                    <p>A calculadora fica no ícone de calculadora do topo da tela e abre por cima da tela atual.</p>
                    <ul class="space-y-1 ml-4">
                        <li>• <strong>Mover</strong> — clique e arraste pela barra de cima</li>
                        <li>• <strong>Fechar</strong> — botão ✕ no canto superior direito</li>
                        <li>• Faz as operações básicas: +, −, ×, ÷</li>
                    </ul>
                    <div class="help-tip">
                        <strong>Dica:</strong> use a calculadora para conferir valores enquanto lança os dados, sem sair da tela atual.
                    </div>
                </div>
            `
        },
        {
            icon: 'file-text',
            color: 'text-rose-500',
            title: 'Geração de PDF — Contratos e recibos',
            content: `
                <div class="space-y-4 text-sm text-gray-600 dark:text-slate-400">
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Contrato do empréstimo</h5>
                        <p>No detalhe do contrato → botão <strong>"Contrato em PDF"</strong>. O contrato traz:</p>
                        <ul class="mt-1 space-y-1 ml-4">
                            <li>• Cabeçalho com logotipo e dados da empresa</li>
                            <li>• Dados do cliente e do contrato</li>
                            <li>• Carnê de amortização completo</li>
                            <li>• Área de assinatura</li>
                        </ul>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Recibo de pagamento</h5>
                        <p>Use o ícone de recibo em um pagamento para gerar os detalhes do pagamento, o saldo restante e os dados do contrato.</p>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Central de impressão</h5>
                        <p>Na ficha do cliente → botão <strong>"Imprimir documentos do cliente"</strong>. Permite:</p>
                        <ul class="mt-1 space-y-1 ml-4">
                            <li>• Selecionar vários documentos para imprimir de uma vez</li>
                            <li>• Contratos de todos os empréstimos + recibos de pagamento</li>
                            <li>• Clicar em "Imprimir selecionados" para abrir todos os PDFs de uma vez</li>
                        </ul>
                    </div>
                    <p class="text-xs text-gray-400 dark:text-slate-500">Todos os PDFs ficam salvos em: <code>~/Library/Application Support/PrazoCerto/pdfs/</code></p>
                </div>
            `
        },
        {
            icon: 'palette',
            color: 'text-pink-500',
            title: 'Temas de cor e interface',
            content: `
                <div class="space-y-4 text-sm text-gray-600 dark:text-slate-400">
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Modo escuro / Modo claro</h5>
                        <p>Botão <i data-lucide="moon" class="w-3 h-3 inline"></i> / <i data-lucide="sun" class="w-3 h-3 inline"></i> na barra superior. A preferência fica salva automaticamente.</p>
                    </div>
                    <div>
                        <h5 class="font-semibold mb-2 text-gray-800 dark:text-white">Temas de cor</h5>
                        <p>5 temas disponíveis em Ajustes → Aparência:</p>
                        <div class="flex items-center gap-3 mt-2 flex-wrap">
                            <div class="flex items-center gap-2"><span class="w-5 h-5 rounded-full bg-blue-500 inline-block"></span> Azul (padrão)</div>
                            <div class="flex items-center gap-2"><span class="w-5 h-5 rounded-full bg-purple-500 inline-block"></span> Roxo</div>
                            <div class="flex items-center gap-2"><span class="w-5 h-5 rounded-full bg-emerald-500 inline-block"></span> Verde-esmeralda</div>
                            <div class="flex items-center gap-2"><span class="w-5 h-5 rounded-full bg-rose-500 inline-block"></span> Rosa</div>
                            <div class="flex items-center gap-2"><span class="w-5 h-5 rounded-full bg-amber-500 inline-block"></span> Âmbar</div>
                        </div>
                        <p class="mt-2">O tema muda na hora a cor dos botões, da barra lateral, do calendário e dos campos em foco.</p>
                    </div>
                </div>
            `
        },
        {
            icon: 'shield-check',
            color: 'text-emerald-500',
            title: 'Risco, fiadores, garantias e cobradores',
            content: `
                <div class="space-y-4 text-sm text-gray-600 dark:text-slate-400">
                    <div><h5 class="font-semibold text-gray-800 dark:text-white mb-1">Fiadores e garantias</h5><p>Cadastre fiadores e avalistas na ficha do contrato, colha a assinatura deles e registre os bens dados em garantia com valor de avaliação, número de série ou placa e a situação do bem.</p></div>
                    <div><h5 class="font-semibold text-gray-800 dark:text-white mb-1">Frequência de pagamento e custo efetivo</h5><p>Contratos novos podem ter parcelas diárias, semanais, quinzenais ou mensais. Taxas de abertura, seguro e juros cobrados na frente reduzem o valor líquido liberado; o custo efetivo mostra a taxa real, considerando as datas de cada fluxo.</p></div>
                    <div><h5 class="font-semibold text-gray-800 dark:text-white mb-1">Multas automáticas</h5><p>Ative em Ajustes. O sistema espera o prazo de carência e cria no máximo uma multa por parcela atrasada. Um teto sobre o principal pode limitar o total das multas automáticas.</p></div>
                    <div><h5 class="font-semibold text-gray-800 dark:text-white mb-1">Carteira em risco e envelhecimento</h5><p>O painel mostra o principal em aberto por faixa de atraso, a carteira em risco (PAR 1/30/60/90), o rendimento da carteira e o que foi recuperado depois que um contrato foi marcado como inadimplente.</p></div>
                    <div><h5 class="font-semibold text-gray-800 dark:text-white mb-1">Cobradores</h5><p>Cadastre os cobradores em Ajustes e atribua cada contrato a um cobrador na criação. O principal sob gestão, o total cobrado, o valor em atraso e a taxa média de cada cobrador aparecem no painel.</p></div>
                </div>
            `
        },
        ];
    },

    render() {
        const content = document.getElementById('page-content');
        const dataFolder = App.isDemoEdition ? 'PrazoCerto Demo' : 'PrazoCerto';
        const sections = this.sections.map(section => ({
            ...section,
            content: section.content.replaceAll(
                '~/Library/Application Support/PrazoCerto/',
                `~/Library/Application Support/${dataFolder}/`
            )
        }));
        content.innerHTML = `
            <div class="max-w-3xl mx-auto pb-8">

                <!-- Banner principal -->
                <div class="glass-card p-6 mb-6 border border-blue-100 dark:border-blue-900/30">
                    <div class="flex items-center gap-4">
                        <div class="w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0"
                             style="background:var(--accent);">
                            <i data-lucide="book-open" class="w-7 h-7 text-white"></i>
                        </div>
                        <div>
                            <h2 class="text-xl font-bold text-gray-800 dark:text-white">${App.appName} — Manual</h2>
                            <p class="text-sm text-gray-500 dark:text-slate-400 mt-0.5">
                                Tudo para usar o app no dia a dia do crediário. Clique em cada seção para abrir.
                            </p>
                        </div>
                    </div>
                </div>

                <!-- Busca -->
                <div class="relative mb-5">
                    <i data-lucide="search" class="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"></i>
                    <input type="text" id="help-search" class="input pl-11" placeholder="Buscar na ajuda..."
                           oninput="HelpPage.search(this.value)">
                </div>

                <!-- Seções em acordeão -->
                <div id="help-sections" class="space-y-2">
                    ${sections.map((s, i) => `
                        <div class="help-section glass-card" id="help-sec-${i}">
                            <div class="help-section-header" aria-expanded="false"
                                 onclick="HelpPage.toggle(${i})">
                                <div class="flex items-center gap-3">
                                    <div class="w-9 h-9 rounded-xl flex items-center justify-center bg-gray-50 dark:bg-slate-800/80 flex-shrink-0">
                                        <i data-lucide="${s.icon}" class="w-5 h-5 ${s.color}"></i>
                                    </div>
                                    <span class="font-semibold text-gray-800 dark:text-white text-sm">${s.title}</span>
                                </div>
                                <i data-lucide="chevron-down" class="w-5 h-5 text-gray-400 help-chevron flex-shrink-0"></i>
                            </div>
                            <div class="help-section-body" id="help-body-${i}">
                                <div class="px-5 pb-5 pt-1 border-t border-gray-100 dark:border-slate-700/50">
                                    ${s.content}
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>

                <!-- Dica do rodapé -->
                <div class="mt-6 p-4 rounded-xl bg-gray-50 dark:bg-slate-800/40 text-center">
                    <p class="text-xs text-gray-400 dark:text-slate-500">
                        <i data-lucide="info" class="w-3 h-3 inline mr-1"></i>
                        Precisa de mais ajuda? Consulte o código-fonte ou fale com o desenvolvedor.
                        Versão ${new Date().getFullYear()} · ${App.appName}
                    </p>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    toggle(index) {
        const header = document.querySelector(`#help-sec-${index} .help-section-header`);
        const body = document.getElementById(`help-body-${index}`);
        const isOpen = body.classList.contains('open');

        body.classList.toggle('open', !isOpen);
        header.setAttribute('aria-expanded', !isOpen);
        lucide.createIcons();
    },

    search(query) {
        const q = query.toLowerCase().trim();
        this.sections.forEach((s, i) => {
            const sec = document.getElementById(`help-sec-${i}`);
            if (!sec) return;
            const text = (s.title + ' ' + s.content).toLowerCase();
            const match = !q || text.includes(q);
            sec.style.display = match ? '' : 'none';

            // Abre sozinho as seções que combinam com a busca
            if (q && match) {
                const body = document.getElementById(`help-body-${i}`);
                const header = document.querySelector(`#help-sec-${i} .help-section-header`);
                body.classList.add('open');
                header.setAttribute('aria-expanded', 'true');
            } else if (!q) {
                const body = document.getElementById(`help-body-${i}`);
                const header = document.querySelector(`#help-sec-${i} .help-section-header`);
                body.classList.remove('open');
                header.setAttribute('aria-expanded', 'false');
            }
        });
    }
};
