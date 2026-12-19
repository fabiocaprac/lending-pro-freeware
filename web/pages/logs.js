/**
 * Prazo Certo — Página de registros do sistema
 * Mostra os registros persistentes para diagnóstico. Todos os erros, avisos
 * e eventos aparecem aqui com data/hora e sobrevivem ao reiniciar o app.
 */

window.LogsPage = {
    _refreshInterval: null,
    _currentFilter: 'ALL',
    _autoRefresh: false,

    render() {
        return `
        <div class="logs-page">
            <!-- Cabeçalho -->
            <div class="page-header" style="margin-bottom: 1.5rem;">
                <div>
                    <h1 class="page-title" style="display:flex;align-items:center;gap:0.5rem;">
                        <i data-lucide="scroll-text" class="w-5 h-5"></i> Registros do sistema
                    </h1>
                    <p class="page-subtitle">Todos os erros e eventos ficam salvos aqui — mesmo depois de reiniciar</p>
                </div>
                <div style="display:flex;gap:0.75rem;align-items:center;flex-wrap:wrap;">
                    <label style="display:flex;align-items:center;gap:0.5rem;font-size:0.85rem;color:var(--text-secondary);cursor:pointer;">
                        <input type="checkbox" id="log-auto-refresh" style="cursor:pointer;">
                        Atualizar sozinho (10s)
                    </label>
                    <button class="btn btn-secondary" id="log-open-folder-btn" onclick="LogsPage.openLogFolder()">
                        <i data-lucide="folder-open" class="w-4 h-4"></i> Abrir pasta
                    </button>
                    <button class="btn btn-secondary" id="log-refresh-btn" onclick="LogsPage.loadLogs()">
                        <i data-lucide="refresh-cw" class="w-4 h-4"></i> Atualizar
                    </button>
                    <button class="btn btn-danger" id="log-clear-btn" onclick="LogsPage.clearLogs()">
                        <i data-lucide="trash-2" class="w-4 h-4"></i> Limpar registros
                    </button>
                </div>
            </div>

            <!-- Cartões de estatísticas -->
            <div class="logs-stats-row" id="logs-stats-row">
                <div class="log-stat-card">
                    <div class="log-stat-icon"><i data-lucide="file-text" class="w-5 h-5"></i></div>
                    <div>
                        <div class="log-stat-value" id="stat-size">—</div>
                        <div class="log-stat-label">Tamanho do arquivo</div>
                    </div>
                </div>
                <div class="log-stat-card log-stat-errors">
                    <div class="log-stat-icon"><i data-lucide="circle-x" class="w-5 h-5"></i></div>
                    <div>
                        <div class="log-stat-value" id="stat-errors">—</div>
                        <div class="log-stat-label">Total de erros</div>
                    </div>
                </div>
                <div class="log-stat-card log-stat-warnings">
                    <div class="log-stat-icon"><i data-lucide="triangle-alert" class="w-5 h-5"></i></div>
                    <div>
                        <div class="log-stat-value" id="stat-warnings">—</div>
                        <div class="log-stat-label">Avisos</div>
                    </div>
                </div>
                <div class="log-stat-card">
                    <div class="log-stat-icon"><i data-lucide="list-ordered" class="w-5 h-5"></i></div>
                    <div>
                        <div class="log-stat-value" id="stat-lines">—</div>
                        <div class="log-stat-label">Total de linhas</div>
                    </div>
                </div>
                <div class="log-stat-card" style="flex:1.5;">
                    <div class="log-stat-icon"><i data-lucide="folder-tree" class="w-5 h-5"></i></div>
                    <div style="overflow:hidden;">
                        <div class="log-stat-value" id="stat-path" style="font-size:0.7rem;word-break:break-all;opacity:0.7;">—</div>
                        <div class="log-stat-label">Arquivo de registro</div>
                    </div>
                </div>
            </div>

            <!-- Filtros -->
            <div class="logs-filter-bar">
                <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
                    <button class="log-filter-btn active" data-level="ALL" onclick="LogsPage.setFilter('ALL', this)">Todos</button>
                    <button class="log-filter-btn" data-level="ERROR" onclick="LogsPage.setFilter('ERROR', this)">
                        <span class="log-badge log-badge-error">ERRO</span>
                    </button>
                    <button class="log-filter-btn" data-level="CRITICAL" onclick="LogsPage.setFilter('CRITICAL', this)">
                        <span class="log-badge log-badge-critical">CRÍTICO</span>
                    </button>
                    <button class="log-filter-btn" data-level="WARNING" onclick="LogsPage.setFilter('WARNING', this)">
                        <span class="log-badge log-badge-warning">AVISO</span>
                    </button>
                    <button class="log-filter-btn" data-level="INFO" onclick="LogsPage.setFilter('INFO', this)">
                        <span class="log-badge log-badge-info">INFO</span>
                    </button>
                    <button class="log-filter-btn" data-level="DEBUG" onclick="LogsPage.setFilter('DEBUG', this)">
                        <span class="log-badge log-badge-debug">DEBUG</span>
                    </button>
                </div>
                <div style="display:flex;align-items:center;gap:0.5rem;">
                    <label style="font-size:0.8rem;color:var(--text-secondary);">Mostrar:</label>
                    <select id="log-limit-select" style="background:var(--bg-tertiary);color:var(--text-primary);border:1px solid var(--border-color);border-radius:6px;padding:4px 8px;font-size:0.82rem;" onchange="LogsPage.loadLogs()">
                        <option value="50">Últimos 50</option>
                        <option value="200" selected>Últimos 200</option>
                        <option value="500">Últimos 500</option>
                        <option value="1000">Últimos 1000</option>
                    </select>
                </div>
            </div>

            <!-- Entradas do registro -->
            <div class="log-entries-container" id="log-entries-container">
                <div class="loading-state" id="logs-loading">
                    <div class="spinner"></div>
                    <p>Carregando registros...</p>
                </div>
                <div id="log-entries-list" style="display:none;"></div>
                <div class="empty-state" id="logs-empty" style="display:none;">
                    <i data-lucide="inbox" class="w-10 h-10 mb-4"></i>
                    <h3>Nenhum registro encontrado</h3>
                    <p>Nenhuma entrada corresponde ao filtro selecionado.</p>
                </div>
            </div>
        </div>
        `;
    },

    async init() {
        await this.loadStats();
        await this.loadLogs();

        // Alternância de atualização automática
        document.getElementById('log-auto-refresh').addEventListener('change', (e) => {
            this._autoRefresh = e.target.checked;
            if (this._autoRefresh) {
                this._refreshInterval = setInterval(() => this.loadLogs(), 10000);
            } else {
                clearInterval(this._refreshInterval);
            }
        });
    },

    async loadStats() {
        try {
            const stats = await pywebview.api.get_log_stats();
            if (stats && stats.exists) {
                document.getElementById('stat-size').textContent = stats.size_kb + ' KB';
                document.getElementById('stat-errors').textContent = stats.errors.toLocaleString('pt-BR');
                document.getElementById('stat-warnings').textContent = stats.warnings.toLocaleString('pt-BR');
                document.getElementById('stat-lines').textContent = stats.total_lines.toLocaleString('pt-BR');
                document.getElementById('stat-path').textContent = stats.path || '—';
            } else {
                document.getElementById('stat-size').textContent = '0 KB';
                document.getElementById('stat-errors').textContent = '0';
                document.getElementById('stat-warnings').textContent = '0';
                document.getElementById('stat-lines').textContent = '0';
                document.getElementById('stat-path').textContent = '(nenhum registro ainda)';
            }
        } catch (e) {
            console.error('Não foi possível carregar as estatísticas do registro', e);
        }
    },

    async loadLogs() {
        const limit = parseInt(document.getElementById('log-limit-select')?.value || 200);
        const loading = document.getElementById('logs-loading');
        const list = document.getElementById('log-entries-list');
        const empty = document.getElementById('logs-empty');

        if (loading) loading.style.display = 'flex';
        if (list) list.style.display = 'none';
        if (empty) empty.style.display = 'none';

        try {
            const result = await pywebview.api.get_logs(limit, this._currentFilter);
            const entries = result?.entries || [];

            if (loading) loading.style.display = 'none';

            if (entries.length === 0) {
                if (empty) empty.style.display = 'flex';
                return;
            }

            if (list) {
                list.style.display = 'block';
                list.innerHTML = entries.map(e => this.renderEntry(e)).join('');
            }

            // Atualiza as estatísticas também
            await this.loadStats();
        } catch (e) {
            if (loading) loading.style.display = 'none';
            if (list) {
                list.style.display = 'block';
                list.innerHTML = `<div class="log-entry log-entry-error">
                    <span class="log-badge log-badge-error">ERRO</span>
                    <span>Não foi possível carregar os registros: ${e.message || e}</span>
                </div>`;
            }
        }
    },

    renderEntry(entry) {
        const level = (entry.level || 'INFO').trim();
        const levelClass = {
            'ERROR': 'error',
            'CRITICAL': 'critical',
            'WARNING': 'warning',
            'INFO': 'info',
            'DEBUG': 'debug'
        }[level] || 'info';

        const levelLabel = {
            'ERROR': 'ERRO',
            'CRITICAL': 'CRÍTICO',
            'WARNING': 'AVISO',
            'INFO': 'INFO',
            'DEBUG': 'DEBUG'
        }[level] || level;

        // Mensagens de várias linhas (ex.: tracebacks)
        const lines = (entry.message || '').split('\n');
        const firstLine = lines[0];
        const restLines = lines.slice(1).join('\n').trim();

        const hasTraceback = restLines.length > 0;
        const id = 'log_' + Math.random().toString(36).substr(2, 9);

        return `
        <div class="log-entry log-entry-${levelClass}">
            <div class="log-entry-header">
                <span class="log-badge log-badge-${levelClass}">${levelLabel}</span>
                <span class="log-timestamp">${entry.timestamp || ''}</span>
                ${entry.source ? `<span class="log-source">${entry.source}</span>` : ''}
                <span class="log-message-text">${this.escapeHtml(firstLine)}</span>
                ${hasTraceback ? `<button class="log-expand-btn" onclick="LogsPage.toggleTraceback('${id}')">Detalhes</button>` : ''}
            </div>
            ${hasTraceback ? `<pre class="log-traceback" id="${id}" style="display:none;">${this.escapeHtml(restLines)}</pre>` : ''}
        </div>`;
    },

    toggleTraceback(id) {
        const el = document.getElementById(id);
        if (!el) return;
        const btn = el.previousElementSibling?.querySelector('.log-expand-btn');
        if (el.style.display === 'none') {
            el.style.display = 'block';
            if (btn) btn.textContent = 'Ocultar';
        } else {
            el.style.display = 'none';
            if (btn) btn.textContent = 'Detalhes';
        }
    },

    setFilter(level, btn) {
        this._currentFilter = level;
        document.querySelectorAll('.log-filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.loadLogs();
    },

    async clearLogs() {
        if (!confirm('Limpar todos os registros atuais? Os arquivos antigos de registro serão mantidos.')) return;
        try {
            const r = await pywebview.api.clear_logs();
            if (r?.success) {
                UI.toast('Registros limpos com sucesso.', 'success');
                await this.loadLogs();
            } else {
                UI.toast('Não foi possível limpar os registros.', 'error');
            }
        } catch (e) {
            UI.toast('Erro: ' + e, 'error');
        }
    },

    async openLogFolder() {
        try {
            const stats = await pywebview.api.get_log_stats();
            if (stats?.log_dir) {
                await pywebview.api.open_file(stats.log_dir);
            }
        } catch (e) {
            UI.toast('Não foi possível abrir a pasta.', 'error');
        }
    },

    escapeHtml(str) {
        if (!str) return '';
        return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    },

    destroy() {
        if (this._refreshInterval) {
            clearInterval(this._refreshInterval);
            this._refreshInterval = null;
        }
    }
};
