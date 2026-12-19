/**
 * Prazo Certo — Página do painel
 */
const DashboardPage = {
    async render() {
        const content = document.getElementById('page-content');

        const [stats, collections, recentPayments, overdueAlerts, collectorPerformance] = await Promise.all([
            App.api('get_dashboard_stats'),
            App.api('get_today_collections'),
            App.api('get_recent_payments', 5),
            App.api('get_overdue_alerts'),
            App.api('get_collector_performance'),
        ]);

        const criticalCount = overdueAlerts.filter(a => a.severity === 'critical' || a.severity === 'high').length;

        content.innerHTML = `
            <!-- Grade de indicadores -->
            <div class="dashboard-stats grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6 stagger">
                ${UI.statCard('banknote', 'Capital ativo', UI.formatCurrency(stats.active_capital), 'blue', `${stats.active_loans} empréstimos ativos`)}
                ${UI.statCard('trending-up', 'Juros recebidos', UI.formatCurrency(stats.interest_collected), 'green', 'Pagamentos e juros antecipados')}
                ${UI.statCard('alert-triangle', 'Inadimplência', UI.formatPercent(stats.delinquency_rate, 1), 'red', `${stats.defaulted_loans} contratos inadimplentes`)}
                ${UI.statCard('users', 'Total de clientes', stats.client_count, 'purple', `${stats.active_loans} clientes com contrato ativo`)}
            </div>

            <!-- Risco e rentabilidade -->
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6 stagger">
                ${UI.statCard('shield-alert', 'PAR 30', UI.formatPercent(stats.par_30), (stats.par_30 || 0) > 10 ? 'red' : 'amber', `${UI.formatCurrency((stats.aging_buckets?.['31_60'] || 0) + (stats.aging_buckets?.['61_90'] || 0) + (stats.aging_buckets?.['90_plus'] || 0))} em risco`)}
                ${UI.statCard('chart-no-axes-combined', 'CET médio', UI.formatPercent(stats.average_taeg), 'purple', 'Ponderado pelo principal ativo')}
                ${UI.statCard('badge-percent', 'Rentabilidade da carteira', UI.formatPercent(stats.effective_yield), 'green', `${UI.formatCurrency(stats.fee_income || 0)} taxas registradas`)}
                ${UI.statCard('life-buoy', 'Recuperação pós-inadimplência', UI.formatPercent(stats.post_default_recovery_rate), 'blue', `${UI.formatCurrency(stats.post_default_recovered || 0)} recuperado`)}
            </div>

            <div class="glass-card p-5 mb-6">
                <div class="flex items-center justify-between mb-4"><h3 class="font-bold">Envelhecimento da carteira</h3><span class="text-xs" style="color:var(--text-tertiary)">Principal em aberto: ${UI.formatCurrency(stats.gross_outstanding_principal || 0)}</span></div>
                <div class="grid grid-cols-2 md:grid-cols-5 gap-3">
                    ${[['Em dia','current','#34C759'],['1–30 dias','1_30','#FFCC00'],['31–60 dias','31_60','#FF9500'],['61–90 dias','61_90','#FF3B30'],['90+ dias','90_plus','#AF1E2D']].map(([label,key,color]) => `
                        <div class="rounded-xl p-3" style="background:var(--surface-2); border-top:3px solid ${color};">
                            <p class="text-xs" style="color:var(--text-tertiary)">${label}</p><p class="font-bold mt-1">${UI.formatCurrency(stats.aging_buckets?.[key] || 0)}</p>
                        </div>`).join('')}
                </div>
            </div>

            ${collectorPerformance?.length ? `<div class="glass-card p-5 mt-6">
                <h3 class="font-bold mb-4 flex items-center gap-2"><i data-lucide="route" class="w-5 h-5 text-blue-500"></i> Desempenho dos cobradores</h3>
                <div class="overflow-x-auto"><table class="data-table"><thead><tr><th>Cobrador</th><th>Contratos</th><th>Carteira</th><th>Recebido</th><th>Em atraso</th><th>CET médio</th></tr></thead><tbody>
                    ${collectorPerformance.map(c => `<tr><td><span class="font-semibold">${c.name}</span>${!c.active ? '<span class="ml-2 text-xs text-gray-400">Inativo</span>' : ''}</td><td>${c.active_loans || 0} ativos / ${c.loan_count || 0}</td><td>${UI.formatCurrency(c.principal_managed || 0)}</td><td class="text-green-600">${UI.formatCurrency(c.collected || 0)}</td><td class="text-red-500">${UI.formatCurrency(c.overdue_amount || 0)}</td><td>${UI.formatPercent(c.average_taeg)}</td></tr>`).join('')}
                </tbody></table></div>
            </div>` : ''}

            ${overdueAlerts.length > 0 ? `
            <!-- Faixa de alerta de atraso -->
            <div class="glass-card p-4 mb-5 cursor-pointer" onclick="App.navigate('alerts')"
                 style="border: 1px solid rgba(255,59,48,0.30); background: rgba(255,59,48,0.06);">
                <div class="flex items-center justify-between gap-3 flex-wrap">
                    <div class="flex items-center gap-3">
                        <div class="w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0"
                             style="background: rgba(255,59,48,0.12);">
                            <i data-lucide="bell-ring" class="w-5 h-5 animate-bounce" style="color:#FF3B30"></i>
                        </div>
                        <div>
                            <p class="font-bold text-sm" style="color:#FF3B30">
                                ${overdueAlerts.length} cliente${overdueAlerts.length > 1 ? 's' : ''} com parcela${overdueAlerts.length > 1 ? 's' : ''} em atraso
                                ${criticalCount > 0 ? `— <span style="color:#FF2D55">${criticalCount} crítico${criticalCount > 1 ? 's' : ''}</span>` : ''}
                            </p>
                            <p class="text-xs" style="color:var(--text-tertiary)">
                                Total vencido: ${UI.formatCurrency(overdueAlerts.reduce((s, a) => s + a.total_overdue_amount, 0))}
                                • Abra os alertas para cobrar no WhatsApp
                            </p>
                        </div>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-xs px-3 py-1 rounded-full font-semibold"
                              style="background:#FF3B30; color:white;">
                            Ver alertas →
                        </span>
                    </div>
                </div>
                ${criticalCount > 0 ? `
                <div class="mt-3 pt-3 flex flex-wrap gap-2" style="border-top: 0.5px solid rgba(255,59,48,0.15);">
                    ${overdueAlerts.filter(a => a.severity === 'critical' || a.severity === 'high').slice(0, 4).map(a => `
                        <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs"
                             style="background: rgba(255,59,48,0.08); border: 1px solid rgba(255,59,48,0.15);">
                            <div class="w-1.5 h-1.5 rounded-full" style="background:#FF3B30"></div>
                            <span style="color:var(--text-primary)">${a.first_name} ${a.last_name}</span>
                            <span style="color:#FF3B30; font-weight:600">${a.days_overdue} dias</span>
                        </div>
                    `).join('')}
                    ${overdueAlerts.filter(a => a.severity === 'critical' || a.severity === 'high').length > 4 ?
                        `<span class="text-xs px-2 py-1" style="color:var(--text-tertiary)">+${overdueAlerts.filter(a => a.severity === 'critical' || a.severity === 'high').length - 4} a mais…</span>` : ''}
                </div>` : ''}
            </div>` : ''}

            <div class="dashboard-main-grid grid grid-cols-1 lg:grid-cols-3 gap-6">
                <!-- Cobranças de hoje -->
                <div class="lg:col-span-2 glass-card p-5">
                    <div class="flex items-center justify-between mb-4">
                        <div class="flex items-center gap-3">
                            <div class="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-xl">
                                <i data-lucide="calendar-check" class="w-5 h-5 text-amber-600 dark:text-amber-400"></i>
                            </div>
                            <div>
                                <h3 class="font-bold text-gray-800 dark:text-white">Cobranças de hoje</h3>
                                <p class="text-xs text-gray-400 dark:text-slate-500">${new Date().toLocaleDateString('pt-BR', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</p>
                            </div>
                        </div>
                        <span class="badge badge-pending">${collections.length} vencendo hoje</span>
                    </div>
                    
                    ${collections.length === 0 ? `
                        <div class="text-center py-8">
                            <i data-lucide="check-circle" class="w-10 h-10 text-green-400 mx-auto mb-2"></i>
                            <p class="text-gray-400 dark:text-slate-500">Nenhuma cobrança vence hoje</p>
                        </div>
                    ` : `
                        <div class="space-y-2 max-h-80 overflow-y-auto">
                            ${collections.map(c => `
                                <div class="flex items-center justify-between p-3 rounded-xl bg-gray-50/50 dark:bg-slate-800/50 hover:bg-gray-100/50 dark:hover:bg-slate-700/50 transition cursor-pointer"
                                     onclick="App.navigate('loan_detail', {id: ${c.loan_id}})">
                                    <div class="flex items-center gap-3">
                                        <div class="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center text-white text-sm font-bold">
                                            ${c.first_name[0]}${c.last_name[0]}
                                        </div>
                                        <div>
                                            <p class="font-semibold text-sm text-gray-800 dark:text-white">${c.first_name} ${c.last_name}</p>
                                            <p class="text-xs text-gray-400 dark:text-slate-500">${c.client_id} • Parcela ${c.month_number}</p>
                                        </div>
                                    </div>
                                    <div class="text-right">
                                        <p class="font-bold text-sm text-gray-800 dark:text-white">${UI.formatCurrency(c.total_due)}</p>
                                        <p class="text-xs text-gray-400 dark:text-slate-500">${c.contact || 'Sem telefone'}</p>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                        <div class="mt-3 pt-3 border-t border-gray-100 dark:border-slate-700/50 flex justify-between items-center">
                            <span class="text-sm text-gray-500 dark:text-slate-400">Total previsto</span>
                            <span class="font-bold text-lg text-amber-600 dark:text-amber-400">${UI.formatCurrency(stats.today_amount)}</span>
                        </div>
                    `}
                </div>

                <!-- Últimos pagamentos -->
                <div class="glass-card p-5">
                    <div class="flex items-center gap-3 mb-4">
                        <div class="p-2 bg-green-100 dark:bg-green-900/30 rounded-xl">
                            <i data-lucide="trending-up" class="w-5 h-5 text-green-600 dark:text-green-400"></i>
                        </div>
                        <h3 class="font-bold text-gray-800 dark:text-white">Últimos pagamentos</h3>
                    </div>
                    
                    ${recentPayments.length === 0 ? `
                        <p class="text-center text-gray-400 dark:text-slate-500 py-8 text-sm">Nenhum pagamento registrado</p>
                    ` : `
                        <div class="space-y-3">
                            ${recentPayments.map(p => `
                                <div class="flex items-center justify-between">
                                    <div>
                                        <p class="text-sm font-medium text-gray-700 dark:text-slate-300">${p.first_name} ${p.last_name}</p>
                                        <p class="text-xs text-gray-400 dark:text-slate-500">${UI.formatDate(p.payment_date)} • ${UI.paymentMethodLabel(p.payment_method)}</p>
                                    </div>
                                    <span class="text-sm font-bold text-green-600 dark:text-green-400">+${UI.formatCurrency(p.amount)}</span>
                                </div>
                            `).join('')}
                        </div>
                    `}
                </div>
            </div>

            <!-- Barra de atalhos -->
            <div class="mt-6 grid grid-cols-1 md:grid-cols-4 gap-4 stagger">
                <div class="glass-card p-4 flex items-center gap-4 cursor-pointer" onclick="App.navigate('calendar')">
                    <div class="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                        <i data-lucide="calendar" class="w-5 h-5 text-blue-600 dark:text-blue-400"></i>
                    </div>
                    <div>
                        <p class="text-sm font-semibold text-gray-800 dark:text-white">Agenda de cobrança</p>
                        <p class="text-xs text-gray-400 dark:text-slate-500">Ver próxima cobrança →</p>
                    </div>
                </div>
                <div class="glass-card p-4 flex items-center gap-4 cursor-pointer" onclick="App.navigate('alerts')"
                     style="${overdueAlerts.length > 0 ? 'border: 1px solid rgba(255,59,48,0.25);' : ''}">
                    <div class="p-2 rounded-xl" style="background: ${overdueAlerts.length > 0 ? 'rgba(255,59,48,0.10)' : 'rgba(255,59,48,0.06)'}">
                        <i data-lucide="bell-ring" class="w-5 h-5" style="color:#FF3B30"></i>
                    </div>
                    <div>
                        <p class="text-sm font-semibold text-gray-800 dark:text-white">
                            Alertas
                            ${overdueAlerts.length > 0 ? `<span class="ml-1 text-xs font-bold px-1.5 py-0.5 rounded-full text-white" style="background:#FF3B30">${overdueAlerts.length}</span>` : ''}
                        </p>
                        <p class="text-xs text-gray-400 dark:text-slate-500">Atrasos e SMS →</p>
                    </div>
                </div>
                <div class="glass-card p-4 flex items-center gap-4 cursor-pointer" onclick="App.navigate('settings')">
                    <div class="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl">
                        <i data-lucide="download" class="w-5 h-5 text-purple-600 dark:text-purple-400"></i>
                    </div>
                    <div>
                        <p class="text-sm font-semibold text-gray-800 dark:text-white">Exportar dados</p>
                        <p class="text-xs text-gray-400 dark:text-slate-500">Excel, backup, sincronização →</p>
                    </div>
                </div>
                <div class="glass-card p-4 flex items-center gap-4 cursor-pointer" onclick="App.navigate('commissions')">
                    <div class="p-2 bg-amber-100 dark:bg-amber-900/30 rounded-xl">
                        <i data-lucide="gift" class="w-5 h-5 text-amber-600 dark:text-amber-400"></i>
                    </div>
                    <div>
                        <p class="text-sm font-semibold text-gray-800 dark:text-white">Comissões de indicação</p>
                        <p class="text-xs text-gray-400 dark:text-slate-500">Ver indicações →</p>
                    </div>
                </div>
            </div>
        `;
    }
};
