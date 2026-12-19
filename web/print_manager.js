/**
 * Prazo Certo — PrintManager
 * Sistema inteligente de impressão conforme o contexto.
 * - Botão de imprimir no topo — adapta a ação à página ativa
 * - Visualizador de PDF em tela cheia integrado ao aplicativo
 * - Gera o PDF certo conforme o contexto (carnê, cliente, recibo…)
 */

const PrintManager = {

    _currentPdfPath: null,
    _currentPdfTitle: null,

    // ─── Entrada principal (botão do topo) ────────────────────────
    async smartPrint() {
        const page = App.currentPage;
        const params = App.currentParams || {};

        SoundEngine.click();

        switch (page) {
            case 'loan_detail':
                await this.printLoanDetail(params.id);
                break;

            case 'client_detail':
                // Abre a central de impressão do cliente
                if (window.ClientDetailPage && ClientDetailPage.clientId) {
                    ClientDetailPage.openPrintCenter();
                } else {
                    UI.toast('Abra a ficha do cliente para imprimir os documentos.', 'info');
                }
                break;

            case 'dashboard':
                await this.printDashboard();
                break;

            case 'clients':
                await this.printClientsList();
                break;

            case 'loans':
                await this.printLoansList();
                break;

            case 'payments':
                await this.printPaymentsList();
                break;

            case 'calendar':
                await this.printCalendar();
                break;

            case 'alerts':
                await this.printAlerts();
                break;

            default:
                // Impressão HTML genérica da página
                window.print();
                break;
        }
    },

    // ─── Detalhe do empréstimo: menu de impressão ────────────────
    async printLoanDetail(loanId) {
        if (!loanId) { UI.toast('Nenhum empréstimo selecionado.', 'warning'); return; }

        // Pequeno menu contextual
        const menuHtml = `
            <div class="space-y-2 py-1">
                <button onclick="UI.closeModal(); PrintManager.openAmortizationPdf(${loanId})"
                        class="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800/60 transition text-left">
                    <div class="w-9 h-9 rounded-xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center flex-shrink-0">
                        <i data-lucide="calendar-range" class="w-4 h-4 text-blue-600 dark:text-blue-400"></i>
                    </div>
                    <div>
                        <p class="font-semibold text-sm text-gray-800 dark:text-white">Carnê / amortização</p>
                        <p class="text-xs text-gray-400 dark:text-slate-500">Tabela completa de parcelas</p>
                    </div>
                    <i data-lucide="chevron-right" class="w-4 h-4 text-gray-300 ml-auto"></i>
                </button>
                <button onclick="UI.closeModal(); PrintManager.openContractPdf(${loanId})"
                        class="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800/60 transition text-left">
                    <div class="w-9 h-9 rounded-xl bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center flex-shrink-0">
                        <i data-lucide="file-signature" class="w-4 h-4 text-purple-600 dark:text-purple-400"></i>
                    </div>
                    <div>
                        <p class="font-semibold text-sm text-gray-800 dark:text-white">Contrato de empréstimo</p>
                        <p class="text-xs text-gray-400 dark:text-slate-500">Contrato oficial pronto para assinatura</p>
                    </div>
                    <i data-lucide="chevron-right" class="w-4 h-4 text-gray-300 ml-auto"></i>
                </button>
            </div>
        `;
        UI.showModal('Imprimir empréstimo nº ' + loanId, menuHtml, { width: 'max-w-sm' });
    },

    // ─── Gerar + pré-visualizar: carnê / amortização ─────────────
    async openAmortizationPdf(loanId) {
        this._showPdfViewer(`Carnê — Empréstimo nº ${loanId}`, 'Tabela de parcelas');
        try {
            const result = await App.api('generate_amortization_pdf', loanId);
            if (result.success) {
                this._loadPdfInViewer(result.path, result.b64);
            } else {
                this._pdfError(result.error);
            }
        } catch (e) {
            this._pdfError(String(e));
        }
    },

    // ─── Gerar + pré-visualizar: contrato ────────────────────────
    async openContractPdf(loanId) {
        this._showPdfViewer(`Contrato — Empréstimo nº ${loanId}`, 'Contrato de empréstimo');
        try {
            const result = await App.api('generate_contract_preview', loanId);
            if (result.success) {
                this._loadPdfInViewer(result.path, result.b64);
            } else {
                this._pdfError(result.error);
            }
        } catch (e) {
            this._pdfError(String(e));
        }
    },

    // ─── Gerar + pré-visualizar: recibo de pagamento ─────────────
    async openReceiptPdf(paymentId, loanId) {
        this._showPdfViewer(`Recibo — Pagamento nº ${paymentId}`, 'Recibo de pagamento');
        try {
            const result = await App.api('generate_receipt_preview', paymentId);
            if (result.success) {
                this._loadPdfInViewer(result.path, result.b64);
            } else {
                this._pdfError(result.error);
            }
        } catch (e) {
            this._pdfError(String(e));
        }
    },

    // ─── Painel: impressão HTML ──────────────────────────────────
    async printDashboard() {
        UI.toast('Preparando a impressão do painel...', 'info');
        window.print();
    },

    // ─── Listas: impressão HTML da tela ──────────────────────────
    async printClientsList() {
        UI.toast('Preparando a impressão da lista de clientes...', 'info');
        window.print();
    },

    async printLoansList() {
        UI.toast('Preparando a impressão da lista de empréstimos...', 'info');
        window.print();
    },

    async printPaymentsList() {
        UI.toast('Preparando a impressão dos pagamentos...', 'info');
        window.print();
    },

    async printCalendar() {
        UI.toast('Preparando a impressão da agenda de cobrança...', 'info');
        window.print();
    },

    async printAlerts() {
        UI.toast('Preparando a impressão dos alertas...', 'info');
        window.print();
    },

    // ─── Visualizador: mostra a sobreposição com carregando ──────
    _showPdfViewer(title, subtitle) {
        this._currentPdfPath = null;
        this._currentPdfTitle = title;

        document.getElementById('pdf-viewer-title').textContent = title;
        document.getElementById('pdf-viewer-subtitle').textContent = subtitle;

        const overlay = document.getElementById('pdf-viewer-overlay');
        const loading = document.getElementById('pdf-viewer-loading');
        const frame = document.getElementById('pdf-viewer-frame');

        overlay.classList.remove('hidden');
        overlay.classList.add('pdf-viewer-visible');
        loading.classList.remove('hidden');
        frame.classList.add('hidden');
        frame.src = '';

        // Tecla Esc fecha
        this._escHandler = (e) => { if (e.key === 'Escape') this.closePdfViewer(); };
        document.addEventListener('keydown', this._escHandler);

        lucide.createIcons();
    },

    // ─── Visualizador: carrega o PDF no iframe ───────────────────
    _loadPdfInViewer(path, b64) {
        this._currentPdfPath = path;

        const loading = document.getElementById('pdf-viewer-loading');
        const frame = document.getElementById('pdf-viewer-frame');

        // Usa a data URI em base64 se houver (compatível com pywebview)
        // Senão, tenta o caminho file://
        if (b64) {
            frame.src = b64; // data:application/pdf;base64,...
        } else if (path) {
            // Converte o caminho do macOS em URI file://
            const fileUri = 'file://' + path.replace(/\\/g, '/');
            frame.src = fileUri;
        }

        frame.onload = () => {
            loading.classList.add('hidden');
            frame.classList.remove('hidden');
        };

        // Alternativa: se o iframe não carregar em 3s (o pywebview pode bloquear PDF embutido)
        setTimeout(() => {
            if (!frame.classList.contains('hidden')) return; // já carregado
            loading.classList.add('hidden');
            frame.classList.remove('hidden');
        }, 2500);
    },

    // ─── Visualizador: erro ──────────────────────────────────────
    _pdfError(msg) {
        const loading = document.getElementById('pdf-viewer-loading');
        loading.innerHTML = `
            <i data-lucide="alert-circle" class="w-12 h-12 text-red-400 mb-3"></i>
            <p class="text-white font-semibold">Erro ao gerar o PDF</p>
            <p class="text-white/60 text-sm mt-1">${msg || 'Erro desconhecido'}</p>
            <button onclick="PrintManager.closePdfViewer()" class="mt-4 px-4 py-2 rounded-lg bg-white/10 text-white text-sm hover:bg-white/20 transition">Fechar</button>
        `;
        lucide.createIcons();
    },

    // ─── Fechar o visualizador ───────────────────────────────────
    closePdfViewer() {
        const overlay = document.getElementById('pdf-viewer-overlay');
        overlay.classList.add('pdf-viewer-closing');
        setTimeout(() => {
            overlay.classList.add('hidden');
            overlay.classList.remove('pdf-viewer-visible', 'pdf-viewer-closing');
            const frame = document.getElementById('pdf-viewer-frame');
            frame.src = '';
        }, 280);
        if (this._escHandler) {
            document.removeEventListener('keydown', this._escHandler);
        }
    },

    // ─── Imprimir o PDF em exibição ──────────────────────────────
    printCurrentPdf() {
        if (this._currentPdfPath) {
            App.api('open_and_print_pdf', this._currentPdfPath).then(() => {
                SoundEngine.success();
            });
        } else {
            // Alternativa: imprimir pelo iframe
            const frame = document.getElementById('pdf-viewer-frame');
            if (frame && frame.contentWindow) {
                try { frame.contentWindow.print(); } catch (e) {
                    // Se o cross-origin bloquear, abre o arquivo no aplicativo nativo
                    if (this._currentPdfPath) {
                        App.api('open_file', this._currentPdfPath);
                    }
                }
            }
        }
        SoundEngine.click();
    },

    // ─── Abrir o PDF no visualizador ─────────────────────────────
    downloadCurrentPdf() {
        if (this._currentPdfPath) {
            App.api('open_file', this._currentPdfPath);
            UI.toast('PDF aberto no visualizador.', 'success');
            SoundEngine.success();
        }
    },
};
