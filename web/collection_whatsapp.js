/**
 * Prazo Certo — cobrança por WhatsApp (copiar e colar) + Pix copia-e-cola.
 *
 * Fluxo: abre a pré-visualização editável da mensagem, com botões
 * "Copiar mensagem", "Copiar Pix", "Abrir no WhatsApp" e
 * "Marcar como enviado" (registra no histórico e trava duplicidade).
 */
const WhatsAppCollection = {
    current: null,
    onSent: null,

    escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    },

    /**
     * Abre o modal de cobrança.
     * params: { scheduleId } | { loanId } | { clientId } | { paymentId, situation }
     * options: { onSent } — chamado após marcar como enviado.
     */
    async open(params = {}, options = {}) {
        this.onSent = options.onSent || null;
        const preview = await App.api(
            'preview_collection_message',
            params.scheduleId ?? null,
            params.loanId ?? null,
            params.clientId ?? null,
            params.paymentId ?? null,
            params.situation ?? null
        );
        if (!preview || preview.success === false) {
            UI.toast(preview?.error || 'Não foi possível gerar a mensagem de cobrança.', 'error');
            return;
        }
        this.current = preview;
        this.renderModal();
    },

    renderModal() {
        const p = this.current;
        const blocked = p.blocked_reason
            ? `<div class="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 text-sm text-red-700 dark:text-red-300 flex gap-2">
                   <i data-lucide="alert-triangle" class="w-4 h-4 flex-shrink-0 mt-0.5"></i>
                   <span>${this.escapeHtml(p.blocked_reason)}</span>
               </div>`
            : '';
        const pixWarning = p.pix_error
            ? `<div class="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/40 text-sm text-amber-700 dark:text-amber-300 flex gap-2">
                   <i data-lucide="alert-circle" class="w-4 h-4 flex-shrink-0 mt-0.5"></i>
                   <span>${this.escapeHtml(p.pix_error)}</span>
               </div>`
            : '';
        const phoneNote = p.phone_normalized
            ? `WhatsApp: ${this.escapeHtml(UI.formatPhone(p.contact))}`
            : `⚠ ${this.escapeHtml(p.phone_error || 'Cliente sem telefone válido cadastrado.')} Copie a mensagem e cole na conversa.`;

        UI.showModal('Cobrar no WhatsApp', `
            <div class="space-y-4">
                <div class="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                        <p class="font-bold text-gray-800 dark:text-white">${this.escapeHtml(p.client_name)}</p>
                        <p class="text-xs text-gray-400 dark:text-slate-500">
                            Parcela ${p.installment_number}/${p.total_installments} ·
                            vencimento ${UI.formatDate(p.due_date)} ·
                            ${this.escapeHtml(p.situation_label)}
                        </p>
                        <p class="text-xs text-gray-400 dark:text-slate-500">${phoneNote}</p>
                    </div>
                    <div class="text-right">
                        <p class="font-bold text-lg text-gray-800 dark:text-white">${UI.formatCurrency(p.amount)}</p>
                        <p class="text-xs text-gray-400 dark:text-slate-500">
                            ${p.weekly_count}/${p.weekly_limit || '∞'} mensagens na semana
                        </p>
                    </div>
                </div>

                ${blocked}
                ${pixWarning}

                <div>
                    <label class="text-xs font-semibold text-gray-500 dark:text-slate-400 mb-1 block" for="wa-message">
                        Mensagem (pode editar antes de enviar)
                    </label>
                    <textarea id="wa-message" class="input w-full" rows="7">${this.escapeHtml(p.message)}</textarea>
                </div>

                ${p.pix_payload ? `
                <div>
                    <label class="text-xs font-semibold text-gray-500 dark:text-slate-400 mb-1 block" for="wa-pix">
                        Pix copia-e-cola (${UI.formatCurrency(p.amount)})
                    </label>
                    <textarea id="wa-pix" class="input w-full font-mono text-xs" rows="3" readonly>${this.escapeHtml(p.pix_payload)}</textarea>
                </div>` : ''}

                <div class="grid grid-cols-2 gap-2">
                    <button onclick="WhatsAppCollection.copyMessage()" class="btn btn-outline">
                        <i data-lucide="copy" class="w-4 h-4"></i> Copiar mensagem
                    </button>
                    <button onclick="WhatsAppCollection.copyPix()" class="btn btn-outline" ${p.pix_payload ? '' : 'disabled'}>
                        <i data-lucide="qr-code" class="w-4 h-4"></i> Copiar Pix
                    </button>
                    <button onclick="WhatsAppCollection.openWhatsApp()" class="btn btn-success" ${p.blocked_reason ? 'disabled' : ''}>
                        <i data-lucide="message-circle" class="w-4 h-4"></i> Abrir no WhatsApp
                    </button>
                    <button onclick="WhatsAppCollection.markSent()" class="btn btn-primary" ${p.blocked_reason ? 'disabled' : ''}>
                        <i data-lucide="check" class="w-4 h-4"></i> Marcar como enviado
                    </button>
                </div>
                <p class="text-xs text-gray-400 dark:text-slate-500">
                    Depois de enviar no WhatsApp, toque em “Marcar como enviado” para
                    registrar no histórico e não cobrar a mesma etapa de novo hoje.
                </p>
            </div>
        `, { width: 'max-w-xl' });
    },

    messageText() {
        return document.getElementById('wa-message')?.value?.trim() || '';
    },

    async copyText(text, successMessage) {
        if (!text) {
            UI.toast('Nada para copiar.', 'warning');
            return false;
        }
        try {
            await navigator.clipboard.writeText(text);
        } catch (error) {
            const area = document.createElement('textarea');
            area.value = text;
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            document.execCommand('copy');
            area.remove();
        }
        UI.toast(successMessage, 'success');
        return true;
    },

    copyMessage() {
        return this.copyText(this.messageText(), 'Mensagem copiada. Cole na conversa do WhatsApp.');
    },

    copyPix() {
        return this.copyText(this.current?.pix_payload || '', 'Pix copia-e-cola copiado.');
    },

    openWhatsApp() {
        const p = this.current;
        if (!p) return;
        const text = encodeURIComponent(this.messageText());
        const url = p.phone_normalized
            ? `https://wa.me/${p.phone_normalized}?text=${text}`
            : `https://wa.me/?text=${text}`;
        window.open(url, '_blank', 'noopener');
    },

    async markSent(channel = 'copiar') {
        const p = this.current;
        if (!p) return;
        const result = await App.api(
            'mark_collection_sent',
            p.schedule_id,
            p.situation,
            this.messageText(),
            channel,
            p.payment_id ?? null,
            ''
        );
        if (!result || result.success === false) {
            UI.toast(result?.error || 'Não foi possível registrar o envio.', 'error');
            return;
        }
        UI.toast('Cobrança registrada como enviada.', 'success');
        UI.closeModal();
        if (this.onSent) this.onSent();
    },

    /**
     * Fila do dia agrupada por cliente: um card por cliente com o total
     * na fila e cada parcela com seu botão Cobrar (a trava de duplicidade
     * continua por etapa/parcela, como no backend).
     */
    queueGroups(queue) {
        const groups = new Map();
        (queue || []).forEach(item => {
            const key = item.client_id ?? item.client_name;
            if (!groups.has(key)) groups.set(key, { name: item.client_name, items: [], total: 0, pending: 0 });
            const group = groups.get(key);
            group.items.push(item);
            if (!item.blocked_reason) { group.total += Number(item.amount || 0); group.pending += 1; }
        });
        return [...groups.values()].map(group => `
            <div class="p-3 rounded-xl bg-gray-50/70 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700/50">
                <div class="flex justify-between items-start gap-2 mb-1">
                    <p class="font-semibold text-sm text-gray-800 dark:text-white truncate">${this.escapeHtml(group.name)}</p>
                    <p class="text-right flex-shrink-0">
                        <span class="font-bold text-gray-800 dark:text-white">${UI.formatCurrency(group.total)}</span>
                        <span class="block text-xs text-gray-400 dark:text-slate-500">${group.items.length} parcela(s) na fila</span>
                    </p>
                </div>
                <div class="space-y-1">
                    ${group.items.map(item => this.queueInstallmentRow(item)).join('')}
                </div>
            </div>`).join('');
    },

    /** Parcela dentro do card do cliente na fila. */
    queueInstallmentRow(item) {
        const situationTone = item.days_overdue > 0
            ? 'text-red-600 dark:text-red-400'
            : 'text-amber-600 dark:text-amber-400';
        const status = item.blocked_reason
            ? `<span class="text-gray-400 dark:text-slate-500">${this.escapeHtml(item.blocked_reason)}</span>`
            : `<span class="${situationTone} font-semibold">${this.escapeHtml(item.situation_label)}</span>`;
        return `
            <div class="flex justify-between items-center gap-2 py-1" style="border-top: 0.5px solid var(--surface-2);">
                <p class="text-xs text-gray-500 dark:text-slate-400 min-w-0">
                    Parcela ${item.installment_number} · vence ${UI.formatDate(item.due_date)}
                    ${item.days_overdue > 0 ? `· ${item.days_overdue} dia(s) de atraso` : ''} · ${status}
                </p>
                <p class="flex items-center gap-2 flex-shrink-0">
                    <span class="font-semibold text-sm text-gray-800 dark:text-white">${UI.formatCurrency(item.amount)}</span>
                    <button onclick="WhatsAppCollection.open({scheduleId: ${item.schedule_id}}, {onSent: () => CalendarPage.render()})"
                            class="btn btn-success btn-sm" ${item.blocked_reason ? 'disabled' : ''}>
                        <i data-lucide="message-circle" class="w-3.5 h-3.5"></i> Cobrar
                    </button>
                </p>
            </div>`;
    },

    /** Linha da fila do dia (usada na página Cobrança). */
    queueRow(item) {
        const situationTone = item.days_overdue > 0
            ? 'text-red-600 dark:text-red-400'
            : 'text-amber-600 dark:text-amber-400';
        const status = item.blocked_reason
            ? `<span class="text-xs text-gray-400 dark:text-slate-500">${this.escapeHtml(item.blocked_reason)}</span>`
            : `<span class="text-xs ${situationTone} font-semibold">${this.escapeHtml(item.situation_label)}</span>`;
        return `
            <div class="p-3 rounded-xl bg-gray-50/70 dark:bg-slate-800/50 border border-gray-100 dark:border-slate-700/50">
                <div class="flex justify-between items-start gap-2">
                    <div class="min-w-0">
                        <p class="font-semibold text-sm text-gray-800 dark:text-white truncate">${this.escapeHtml(item.client_name)}</p>
                        <p class="text-xs text-gray-400 dark:text-slate-500">
                            Parcela ${item.installment_number} · vence ${UI.formatDate(item.due_date)}
                            ${item.days_overdue > 0 ? `· ${item.days_overdue} dia(s) de atraso` : ''}
                        </p>
                        ${status}
                    </div>
                    <div class="text-right flex-shrink-0">
                        <p class="font-bold text-gray-800 dark:text-white">${UI.formatCurrency(item.amount)}</p>
                        <button onclick="WhatsAppCollection.open({scheduleId: ${item.schedule_id}}, {onSent: () => CalendarPage.render()})"
                                class="btn btn-success btn-sm mt-1" ${item.blocked_reason ? 'disabled' : ''}>
                            <i data-lucide="message-circle" class="w-3.5 h-3.5"></i> Cobrar
                        </button>
                    </div>
                </div>
            </div>`;
    }
};
