/**
 * Prazo Certo — conciliação bancária por importação (OFX/CSV), Fase 1.
 * O sistema sugere a baixa de cada crédito; quem confirma é a loja.
 */
const ReconciliationPage = {
    queue: null,
    pendingFile: null, // { filename, base64, preview }

    esc(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },

    confidenceBadge(confidence, label) {
        const tones = {
            exato: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
            provavel: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
            manual: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
        };
        return `<span class="text-[11px] font-bold px-2 py-0.5 rounded-full ${tones[confidence] || tones.manual}">${this.esc(label)}</span>`;
    },

    async render() {
        const content = document.getElementById('page-content');
        this.queue = await App.api('get_reconciliation_queue');
        const q = this.queue || {};
        const stats = q.stats || {};
        const suggestions = q.suggestions || [];
        const unmatched = q.unmatched || [];
        const imports = q.imports || [];

        content.innerHTML = `
            <!-- Importar extrato -->
            <div class="glass-card p-5 mb-5">
                <div class="flex items-center gap-3 mb-3 flex-wrap">
                    <div class="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                        <i data-lucide="landmark" class="w-5 h-5 text-blue-600 dark:text-blue-400"></i>
                    </div>
                    <div class="flex-1 min-w-[220px]">
                        <h3 class="font-bold text-gray-800 dark:text-white">Importar extrato do banco</h3>
                        <p class="text-xs text-gray-400 dark:text-slate-500">
                            Exporte o extrato no banco em <strong>OFX</strong> ou <strong>CSV</strong> e suba aqui.
                            O sistema casa cada crédito com a parcela provável e você confirma a baixa em 1 toque.
                            Nada é baixado sozinho, e reimportar o mesmo extrato não duplica.
                        </p>
                    </div>
                    ${q.demo_active ? `
                    <div class="flex gap-2 flex-wrap">
                        <button class="btn btn-ghost btn-sm" onclick="ReconciliationPage.downloadSample('ofx')">
                            <i data-lucide="download" class="w-4 h-4"></i> Extrato de exemplo (OFX)
                        </button>
                        <button class="btn btn-ghost btn-sm" onclick="ReconciliationPage.downloadSample('csv')">
                            <i data-lucide="download" class="w-4 h-4"></i> Exemplo (CSV)
                        </button>
                    </div>` : ''}
                </div>
                <div class="flex items-center gap-3 flex-wrap">
                    <input type="file" id="recon-file" accept=".ofx,.csv,.txt" class="input flex-1 min-w-[220px]"
                           onchange="ReconciliationPage.onFileChosen(this)">
                </div>
                <div id="recon-preview" class="mt-3"></div>
            </div>

            <!-- Indicadores -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
                <div class="glass-card p-4">
                    <p class="text-xs text-gray-400 dark:text-slate-500">Créditos importados</p>
                    <p class="text-xl font-bold text-gray-800 dark:text-white">${stats.credits_total || 0}</p>
                </div>
                <div class="glass-card p-4">
                    <p class="text-xs text-gray-400 dark:text-slate-500">Conciliados</p>
                    <p class="text-xl font-bold text-green-600 dark:text-green-400">${stats.reconciled || 0}</p>
                </div>
                <div class="glass-card p-4">
                    <p class="text-xs text-gray-400 dark:text-slate-500">Aguardando confirmação</p>
                    <p class="text-xl font-bold text-amber-600 dark:text-amber-400">${suggestions.length + unmatched.length}</p>
                </div>
                <div class="glass-card p-4">
                    <p class="text-xs text-gray-400 dark:text-slate-500">Taxa de casamento</p>
                    <p class="text-xl font-bold text-gray-800 dark:text-white">${UI.formatPercent(stats.match_rate || 0, 1)}</p>
                    <p class="text-[11px] text-gray-400 dark:text-slate-500">meta do piloto: ~70% ou mais</p>
                </div>
            </div>

            <!-- Sugestões -->
            <div class="glass-card p-5 mb-5">
                <h3 class="font-bold text-gray-800 dark:text-white mb-1">Sugestões de baixa</h3>
                <p class="text-xs text-gray-400 dark:text-slate-500 mb-4">
                    Confira cliente, parcela e valor antes de confirmar. Rejeitar não baixa nada e a sugestão não volta.
                </p>
                ${suggestions.length === 0 ? `
                    <div class="text-center py-6">
                        <i data-lucide="check-circle" class="w-10 h-10 text-green-400 mx-auto mb-2"></i>
                        <p class="text-sm text-gray-400 dark:text-slate-500">Nenhuma sugestão aguardando. Importe um extrato para conciliar.</p>
                    </div>` : suggestions.map(entry => this.suggestionCard(entry)).join('')}
            </div>

            <!-- Sem casamento -->
            <div class="glass-card p-5 mb-5">
                <h3 class="font-bold text-gray-800 dark:text-white mb-1">Créditos sem casamento</h3>
                <p class="text-xs text-gray-400 dark:text-slate-500 mb-4">
                    Não achei parcela provável. Escolha a parcela manualmente ou ignore se for outro recebimento.
                </p>
                ${unmatched.length === 0 ? `
                    <p class="text-sm text-gray-400 dark:text-slate-500 py-2">Nenhum crédito sem casamento.</p>`
                    : unmatched.map(tx => this.unmatchedCard(tx)).join('')}
            </div>

            <!-- Histórico -->
            <div class="glass-card p-5">
                <h3 class="font-bold text-gray-800 dark:text-white mb-3">Histórico de importações</h3>
                ${imports.length === 0 ? `
                    <p class="text-sm text-gray-400 dark:text-slate-500">Nenhum extrato importado ainda.</p>` : `
                    <div class="overflow-x-auto">
                    <table class="w-full text-sm">
                        <thead><tr class="text-left text-xs text-gray-400 dark:text-slate-500">
                            <th class="py-1 pr-3">Arquivo</th><th class="py-1 pr-3">Formato</th>
                            <th class="py-1 pr-3">Período</th><th class="py-1 pr-3">Novos</th>
                            <th class="py-1 pr-3">Duplicados</th><th class="py-1">Importado em</th>
                        </tr></thead>
                        <tbody>
                        ${imports.map(imp => `
                            <tr class="border-t border-gray-100 dark:border-slate-800">
                                <td class="py-2 pr-3 font-medium text-gray-800 dark:text-white">${this.esc(imp.filename)}</td>
                                <td class="py-2 pr-3 uppercase">${this.esc(imp.format)}</td>
                                <td class="py-2 pr-3">${UI.formatDate(imp.period_start)} a ${UI.formatDate(imp.period_end)}</td>
                                <td class="py-2 pr-3">${imp.new_rows}</td>
                                <td class="py-2 pr-3">${imp.duplicate_rows}</td>
                                <td class="py-2">${UI.formatDateTime(imp.created_at)}</td>
                            </tr>`).join('')}
                        </tbody>
                    </table></div>`}
            </div>
        `;
        lucide.createIcons();
    },

    suggestionCard(entry) {
        const s = entry.suggestion;
        const alternatives = entry.alternatives || [];
        return `
        <div class="border border-gray-100 dark:border-slate-800 rounded-2xl p-4 mb-3">
            <div class="flex items-start justify-between gap-3 flex-wrap">
                <div class="min-w-[220px] flex-1">
                    <div class="flex items-center gap-2 flex-wrap mb-1">
                        ${this.confidenceBadge(s.confidence, s.confidence_label)}
                        <span class="text-xs text-gray-400 dark:text-slate-500">${UI.formatDate(entry.posted_date)}</span>
                        ${entry.txid ? `<span class="text-[11px] font-mono text-gray-400">txid ${this.esc(entry.txid)}</span>` : ''}
                    </div>
                    <p class="font-semibold text-gray-800 dark:text-white">${this.esc(entry.description || 'Crédito sem descrição')}</p>
                    ${entry.payer_name ? `<p class="text-xs text-gray-400 dark:text-slate-500">Pagador: ${this.esc(entry.payer_name)}</p>` : ''}
                    <p class="text-sm mt-2 text-gray-700 dark:text-slate-200">
                        → <strong>${this.esc(s.client_name)}</strong> · parcela ${s.month_number}/${s.total_installments}
                        do contrato #${s.loan_id}, vence ${UI.formatDate(s.due_date)},
                        saldo <strong>${UI.formatCurrency(s.outstanding)}</strong>
                    </p>
                    <p class="text-xs text-gray-400 dark:text-slate-500 mt-1">${(s.reasons || []).map(r => this.esc(r)).join(' · ')}</p>
                    ${alternatives.length ? `
                    <p class="text-xs text-amber-600 dark:text-amber-400 mt-2">
                        Outras parcelas parecidas:
                        ${alternatives.map(a => `${this.esc(a.client_name)} (${UI.formatCurrency(a.outstanding)}, vence ${UI.formatDate(a.due_date)})
                            <button class="underline font-semibold" onclick="ReconciliationPage.confirm(${a.match_id})">baixar esta</button>`).join(' · ')}
                    </p>` : ''}
                </div>
                <div class="text-right">
                    <p class="text-lg font-bold text-green-600 dark:text-green-400 whitespace-nowrap">${UI.formatCurrency(entry.amount)}</p>
                    <div class="flex gap-2 mt-2 justify-end flex-wrap">
                        <button class="btn btn-ghost btn-sm text-red-500" onclick="ReconciliationPage.reject(${s.match_id})">Rejeitar</button>
                        <button class="btn btn-primary btn-sm" onclick="ReconciliationPage.confirm(${s.match_id})">
                            <i data-lucide="check" class="w-4 h-4"></i> Confirmar baixa
                        </button>
                    </div>
                </div>
            </div>
        </div>`;
    },

    unmatchedCard(tx) {
        const installments = (this.queue && this.queue.open_installments) || [];
        const options = installments.map(item => `
            <option value="${item.schedule_id}">
                ${this.esc(item.client_name)} · parcela ${item.month_number}/${item.total_installments}
                · ${UI.formatCurrency(item.outstanding)} · vence ${UI.formatDate(item.due_date)}
            </option>`).join('');
        return `
        <div class="border border-gray-100 dark:border-slate-800 rounded-2xl p-4 mb-3">
            <div class="flex items-start justify-between gap-3 flex-wrap">
                <div class="min-w-[220px] flex-1">
                    <p class="text-xs text-gray-400 dark:text-slate-500">${UI.formatDate(tx.posted_date)}</p>
                    <p class="font-semibold text-gray-800 dark:text-white">${this.esc(tx.description || 'Crédito sem descrição')}</p>
                    ${tx.payer_name ? `<p class="text-xs text-gray-400 dark:text-slate-500">Pagador: ${this.esc(tx.payer_name)}</p>` : ''}
                </div>
                <p class="text-lg font-bold text-green-600 dark:text-green-400 whitespace-nowrap">${UI.formatCurrency(tx.amount)}</p>
            </div>
            <div class="flex gap-2 mt-3 flex-wrap items-center">
                <select id="recon-manual-${tx.id}" class="input flex-1 min-w-[240px]">
                    <option value="">Escolher parcela para baixar…</option>
                    ${options}
                </select>
                <button class="btn btn-primary btn-sm" onclick="ReconciliationPage.confirmManual(${tx.id})">Baixar nesta parcela</button>
                <button class="btn btn-ghost btn-sm" onclick="ReconciliationPage.ignore(${tx.id})">Ignorar crédito</button>
            </div>
        </div>`;
    },

    async onFileChosen(input) {
        const file = input.files && input.files[0];
        const box = document.getElementById('recon-preview');
        if (!file) return;
        box.innerHTML = '<p class="text-sm text-gray-400">Lendo arquivo…</p>';
        const base64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result).split(',')[1] || '');
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
        const preview = await App.api('preview_bank_statement', file.name, base64);
        if (!preview || preview.success === false) {
            // CSV sem colunas reconhecidas ainda devolve prévia p/ mapear.
            if (preview && preview.columns) {
                this.pendingFile = { filename: file.name, base64, preview };
                this.renderPreview(preview);
                return;
            }
            box.innerHTML = `<p class="text-sm text-red-500">${this.esc((preview && preview.error) || 'Não consegui ler o arquivo.')}</p>`;
            return;
        }
        this.pendingFile = { filename: file.name, base64, preview };
        this.renderPreview(preview);
    },

    mappingSelect(field, label, preview) {
        const columns = preview.columns || [];
        const selected = (preview.mapping || {})[field];
        return `
        <label class="text-xs text-gray-500 dark:text-slate-400 flex flex-col gap-1">
            ${label}
            <select id="recon-map-${field}" class="input">
                <option value="">— não usar —</option>
                ${columns.map((col, i) => `<option value="${i}" ${selected === i ? 'selected' : ''}>${this.esc(col)}</option>`).join('')}
            </select>
        </label>`;
    },

    renderPreview(preview) {
        const box = document.getElementById('recon-preview');
        const isCsv = preview.format === 'csv' || (preview.columns || []).length > 0;
        box.innerHTML = `
        <div class="border border-blue-100 dark:border-blue-900/40 rounded-2xl p-4">
            <p class="text-sm text-gray-700 dark:text-slate-200">
                <strong>${this.esc(preview.filename || this.pendingFile.filename)}</strong>
                · formato ${this.esc(preview.format_label || 'CSV')}
                · ${preview.parsed_rows ?? preview.total_rows ?? 0} linha(s) lida(s)
                ${preview.credit_rows != null ? `· ${preview.credit_rows} crédito(s) somando ${UI.formatCurrency(preview.credit_total || 0)}` : ''}
                ${preview.debit_rows != null ? `· ${preview.debit_rows} débito(s)` : ''}
            </p>
            ${preview.needs_mapping ? `
                <p class="text-sm text-amber-600 dark:text-amber-400 mt-2">
                    Não reconheci as colunas deste CSV. Indique qual é a data e qual é o valor:
                </p>` : ''}
            ${isCsv ? `
            <div class="grid grid-cols-2 md:grid-cols-3 gap-3 mt-3">
                ${this.mappingSelect('date', 'Coluna da data *', preview)}
                ${this.mappingSelect('amount', 'Coluna do valor *', preview)}
                ${this.mappingSelect('description', 'Coluna da descrição', preview)}
                ${this.mappingSelect('payer', 'Coluna do pagador', preview)}
                ${this.mappingSelect('credit', 'Coluna de créditos (se separada)', preview)}
                ${this.mappingSelect('debit', 'Coluna de débitos (se separada)', preview)}
            </div>` : ''}
            ${(preview.sample_transactions || []).length ? `
            <div class="mt-3 text-xs text-gray-500 dark:text-slate-400">
                ${preview.sample_transactions.map(t => `
                    <p>${UI.formatDate(t.posted_date)} · ${this.esc(t.description)} · <strong>${UI.formatCurrency(t.amount)}</strong></p>`).join('')}
            </div>` : ''}
            <div class="flex gap-2 mt-4 flex-wrap">
                <button class="btn btn-primary btn-sm" onclick="ReconciliationPage.doImport()">
                    <i data-lucide="upload" class="w-4 h-4"></i> Importar e gerar sugestões
                </button>
                <button class="btn btn-ghost btn-sm" onclick="ReconciliationPage.cancelPreview()">Cancelar</button>
            </div>
        </div>`;
        lucide.createIcons();
    },

    cancelPreview() {
        this.pendingFile = null;
        document.getElementById('recon-preview').innerHTML = '';
        const input = document.getElementById('recon-file');
        if (input) input.value = '';
    },

    currentMapping() {
        const mapping = {};
        for (const field of ['date', 'amount', 'description', 'payer', 'credit', 'debit']) {
            const el = document.getElementById('recon-map-' + field);
            if (el && el.value !== '') mapping[field] = Number(el.value);
        }
        return Object.keys(mapping).length ? mapping : null;
    },

    async doImport() {
        if (!this.pendingFile) return;
        const result = await App.api(
            'import_bank_statement',
            this.pendingFile.filename,
            this.pendingFile.base64,
            '',
            this.currentMapping()
        );
        if (!result || result.success === false) {
            UI.toast((result && result.error) || 'Falha ao importar o extrato.', 'error');
            return;
        }
        UI.toast(
            `Extrato importado: ${result.new_rows} novo(s), ${result.duplicate_rows} duplicado(s) ignorado(s). ` +
            'Confira as sugestões abaixo — nada foi baixado ainda.',
            'success'
        );
        this.pendingFile = null;
        await this.render();
    },

    async confirm(matchId) {
        const result = await App.api('confirm_reconciliation', matchId);
        if (!result || result.success === false) {
            UI.toast((result && result.error) || 'Não consegui confirmar a baixa.', 'error');
            return;
        }
        UI.toast(
            `Baixa confirmada: ${UI.formatCurrency(result.amount)} de ${result.client_name}, ` +
            `parcela ${result.installment_number}. Recibo disponível em Pagamentos.`,
            'success'
        );
        await this.render();
    },

    async reject(matchId) {
        const result = await App.api('reject_reconciliation', matchId);
        if (!result || result.success === false) {
            UI.toast((result && result.error) || 'Não consegui rejeitar a sugestão.', 'error');
            return;
        }
        UI.toast('Sugestão rejeitada. O crédito continua na fila para casamento manual.', 'info');
        await this.render();
    },

    async confirmManual(txId) {
        const select = document.getElementById('recon-manual-' + txId);
        if (!select || !select.value) {
            UI.toast('Escolha a parcela que este crédito vai baixar.', 'error');
            return;
        }
        const result = await App.api(
            'confirm_reconciliation_manual', txId, Number(select.value)
        );
        if (!result || result.success === false) {
            UI.toast((result && result.error) || 'Não consegui confirmar a baixa.', 'error');
            return;
        }
        UI.toast(
            `Baixa manual confirmada: ${UI.formatCurrency(result.amount)} de ${result.client_name}.`,
            'success'
        );
        await this.render();
    },

    async ignore(txId) {
        const result = await App.api('ignore_bank_transaction', txId);
        if (!result || result.success === false) {
            UI.toast((result && result.error) || 'Não consegui ignorar o crédito.', 'error');
            return;
        }
        UI.toast('Crédito ignorado (não baixa parcela nenhuma).', 'info');
        await this.render();
    },

    async downloadSample(fmt) {
        const result = await App.api('get_sample_bank_statement', fmt);
        if (!result || result.success === false) {
            UI.toast((result && result.error) || 'Não consegui gerar o extrato de exemplo.', 'error');
            return;
        }
        const blob = new Blob([result.content], { type: 'text/plain;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = result.filename;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        UI.toast('Extrato de exemplo baixado. Agora suba ele aqui em cima para testar a conciliação.', 'success');
    },
};
