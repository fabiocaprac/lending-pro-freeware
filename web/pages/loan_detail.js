/**
 * Prazo Certo — detalhe do contrato
 * Carnê de parcelas, histórico de pagamentos, PDF e impressão.
 */
const LoanDetailPage = {
    loanId: null,
    loan: null,

    async render(loanId) {
        this.loanId = loanId;
        const content = document.getElementById('page-content');
        const [loan, collectors] = await Promise.all([
            App.api('get_loan', loanId),
            App.api('get_collectors', true),
        ]);

        if (!loan) {
            content.innerHTML = UI.emptyState('file-x', 'Empréstimo não encontrado', 'Este contrato não existe.');
            return;
        }
        this.loan = loan;

        document.getElementById('page-title').textContent = `Contrato nº ${loan.id}`;
        document.getElementById('page-subtitle').textContent = `${loan.first_name} ${loan.last_name} — ${loan.client_id}`;

        const totalDue = Number(loan.total_repayment || (loan.principal + loan.total_interest));
        const paidPct = totalDue > 0 ? Math.min(100, (loan.total_paid / totalDue * 100)) : 0;

        content.innerHTML = `
            <div class="mb-4 flex items-center justify-between flex-wrap gap-2">
                <button onclick="App.navigate('loans')" class="btn btn-ghost btn-sm">
                    <i data-lucide="arrow-left" class="w-4 h-4"></i> Voltar aos contratos
                </button>
                <div class="flex gap-2 flex-wrap">
                    <button onclick="PrintManager.printLoanDetail(LoanDetailPage.loanId)" class="btn btn-ghost btn-sm">
                        <i data-lucide="printer" class="w-4 h-4"></i> Imprimir
                    </button>
                    <button onclick="PrintManager.openContractPdf(LoanDetailPage.loanId)" class="btn btn-outline btn-sm">
                        <i data-lucide="file-text" class="w-4 h-4"></i> Contrato em PDF
                    </button>
                    ${loan.status === 'active' ? `
                        <button onclick="WhatsAppCollection.open({loanId: LoanDetailPage.loanId}, {onSent: () => LoanDetailPage.render(LoanDetailPage.loanId)})" class="btn btn-success btn-sm">
                            <i data-lucide="message-circle" class="w-4 h-4"></i> Cobrar no WhatsApp
                        </button>
                        <button onclick="LoanDetailPage.showExtendForm()" class="btn btn-sm btn-ghost text-blue-500">
                            <i data-lucide="plus-circle" class="w-4 h-4"></i> Prorrogar prazo
                        </button>
                        <button onclick="LoanDetailPage.markDefaulted()" class="btn btn-sm btn-ghost text-red-500">
                            <i data-lucide="alert-circle" class="w-4 h-4"></i> Marcar inadimplente
                        </button>
                    ` : ''}
                </div>
            </div>

            <!-- Resumo do contrato -->
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mb-6 stagger">
                ${UI.statCard('banknote', 'Principal', UI.formatCurrency(loan.principal), 'blue')}
                ${UI.statCard('percent', 'Juros totais', UI.formatCurrency(loan.total_interest), 'amber', `${UI.formatPercent(loan.interest_rate / (loan.original_term_months || loan.term_months))} ao mês · ${UI.formatPercent(loan.interest_rate)} no período`)}
                ${UI.statCard('hand-coins', 'Valor liberado', UI.formatCurrency(loan.disbursed_amount || loan.principal), 'purple', `Taxas: ${UI.formatCurrency((loan.processing_fee || 0) + (loan.insurance_fee || 0))}`)}
                ${UI.statCard('chart-no-axes-combined', 'CET efetivo', UI.formatPercent(loan.taeg), 'amber', loan.interest_deducted_upfront ? 'Juros descontados na liberação' : 'Juros pagos nas parcelas')}
                ${UI.statCard('check-circle', 'Total pago', UI.formatCurrency(loan.total_paid), 'green', `${UI.formatPercent(paidPct, 1)} quitado`)}
                ${UI.statCard('clock', 'Saldo restante', UI.formatCurrency(loan.remaining), loan.remaining <= 0 ? 'green' : 'red', `${loan.installment_count || loan.schedule.length} parcela(s) ${{monthly:'mensais',biweekly:'quinzenais',weekly:'semanais',daily:'diárias'}[loan.repayment_frequency || 'monthly'] || ''}`)}
            </div>

            <!-- Progress Bar -->
            <div class="glass-card p-4 mb-6">
                <div class="flex justify-between text-sm mb-2">
                    <span class="font-medium text-gray-600 dark:text-slate-400">Progresso do pagamento</span>
                    <div class="flex items-center gap-2">
                        ${UI.badge(loan.status)}
                        <span class="text-gray-500 dark:text-slate-400">${UI.formatPercent(paidPct, 1)}</span>
                    </div>
                </div>
                <div class="w-full bg-gray-200 dark:bg-slate-700 rounded-full h-3">
                    <div class="h-3 rounded-full transition-all duration-500 ${loan.status === 'paid' ? 'bg-green-500' : loan.status === 'defaulted' ? 'bg-red-500' : 'bg-blue-500'}"
                         style="width: ${paidPct}%"></div>
                </div>
                <div class="flex justify-between text-xs text-gray-400 dark:text-slate-500 mt-1">
                    <span>${UI.formatCurrency(loan.total_paid)} pago</span>
                    <span>${UI.formatCurrency(totalDue)} total</span>
                </div>
            </div>

            <div class="grid grid-cols-1 xl:grid-cols-5 gap-6">
                <!-- Carnê de parcelas -->
                <div class="xl:col-span-3 glass-card p-5">
                    <div class="flex items-center justify-between mb-4">
                        <h4 class="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                            <i data-lucide="calendar-range" class="w-5 h-5 text-blue-500"></i> Carnê / amortização
                        </h4>
                        <span class="text-xs text-gray-400 dark:text-slate-500">${loan.schedule.length} parcela(s) ${{monthly:'mensais',biweekly:'quinzenais',weekly:'semanais',daily:'diárias'}[loan.repayment_frequency || 'monthly'] || ''}</span>
                    </div>
                    <div class="overflow-x-auto">
                        <table class="w-full text-left border-collapse">
                            <thead>
                                <tr class="text-xs font-semibold text-gray-500 dark:text-slate-400 border-b border-gray-200 dark:border-slate-700">
                                    <th class="py-3 px-4">#</th>
                                    <th class="py-3 px-4">Vencimento</th>
                                    <th class="py-3 px-4 text-right">Principal</th>
                                    <th class="py-3 px-4 text-right">Juros</th>
                                    <th class="py-3 px-4 text-right">Valor da parcela</th>
                                    <th class="py-3 px-4 text-right">Saldo</th>
                                    <th class="py-3 px-4 text-center">Situação</th>
                                    <th class="py-3 px-4 text-center">Cobrar</th>
                                </tr>
                            </thead>
                            <tbody class="divide-y divide-gray-100 dark:divide-slate-800/50">
                            ${(() => {
                return loan.schedule.map(s => {
                    const isPast = new Date(s.due_date) < new Date();
                    const isToday = s.due_date === new Date().toISOString().split('T')[0];
                    const isActuallyPaid = Number(s.allocated || 0) >= Number(s.total_due) - 0.005;
                    const isOverdue = isPast && !isToday && !isActuallyPaid && loan.status === 'active';
                    const bgClass = isToday ? 'bg-amber-50/50 dark:bg-amber-900/20' : isOverdue ? 'bg-red-50/30 dark:bg-red-900/10' : '';
                    return `
                                <tr class="hover:bg-gray-50 dark:hover:bg-slate-800/30 transition-colors ${bgClass} text-sm">
                                    <td class="py-3 px-4 font-mono text-gray-400 dark:text-slate-500">${s.month_number}</td>
                                    <td class="py-3 px-4 font-medium ${isToday ? 'text-amber-600 dark:text-amber-400' : isOverdue ? 'text-red-500 dark:text-red-400' : 'text-gray-700 dark:text-slate-300'}">
                                        ${UI.formatDate(s.due_date)}
                                    </td>
                                    <td class="py-3 px-4 text-right text-gray-600 dark:text-slate-400">${UI.formatCurrency(s.principal_portion)}</td>
                                    <td class="py-3 px-4 text-right text-gray-600 dark:text-slate-400">${UI.formatCurrency(s.interest_portion)}</td>
                                    <td class="py-3 px-4 text-right font-bold ${isToday ? 'text-amber-600 dark:text-amber-400' : isOverdue ? 'text-red-500 dark:text-red-400' : 'text-gray-900 dark:text-white'}">
                                        ${UI.formatCurrency(s.total_due)}
                                    </td>
                                    <td class="py-3 px-4 text-right text-gray-500 dark:text-slate-400">${UI.formatCurrency(s.balance_remaining)}</td>
                                    <td class="py-3 px-4 text-center">
                                        ${isToday ? `<span class="px-2 py-1 bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 rounded-md text-[10px] font-bold uppercase tracking-wider animate-pulse">Hoje</span>` :
                            isActuallyPaid ? `<i data-lucide="check-circle-2" class="w-4 h-4 mx-auto text-green-500"></i>` :
                                isOverdue ? `<i data-lucide="alert-triangle" class="w-4 h-4 mx-auto text-red-400"></i>` :
                                    `<i data-lucide="clock" class="w-4 h-4 mx-auto text-gray-300 dark:text-slate-600"></i>`}
                                    </td>
                                    <td class="py-3 px-4 text-center">
                                        ${!isActuallyPaid && loan.status === 'active' ? `
                                            <button onclick="WhatsAppCollection.open({scheduleId: ${s.id}}, {onSent: () => LoanDetailPage.render(LoanDetailPage.loanId)})"
                                                    class="btn btn-success btn-sm" title="Cobrar esta parcela no WhatsApp">
                                                <i data-lucide="message-circle" class="w-3.5 h-3.5"></i>
                                            </button>` : ''}
                                    </td>
                                </tr>
                            `;
                }).join('');
            })()}
                            </tbody>
                        </table>
                </div>
                </div>

                <!-- Pagamentos e informações -->
                <div class="xl:col-span-2 space-y-4">
                    <div class="glass-card p-5">
                        <div class="flex items-center justify-between mb-4">
                            <h4 class="font-bold text-gray-800 dark:text-white flex items-center gap-2">
                                <i data-lucide="receipt" class="w-5 h-5 text-green-500"></i> Pagamentos
                            </h4>
                            ${loan.status === 'active' ? `
                                <button onclick="LoanDetailPage.showPaymentForm()" class="btn btn-success btn-sm">
                                    <i data-lucide="plus" class="w-4 h-4"></i> Registrar
                                </button>
                            ` : ''}
                        </div>
                        ${loan.payments.length === 0 ? `
                            <p class="text-center text-gray-400 dark:text-slate-500 py-6 text-sm">Nenhum pagamento registrado</p>
                        ` : `
                            <div class="space-y-2 max-h-72 overflow-y-auto">
                                ${loan.payments.map(p => `
                                    <div class="flex items-center justify-between p-3 rounded-xl bg-gray-50/50 dark:bg-slate-800/50">
                                        <div class="min-w-0 flex-1">
                                            <p class="font-semibold text-sm text-green-600 dark:text-green-400">+${UI.formatCurrency(p.amount)}</p>
                                            <p class="text-xs text-gray-400 dark:text-slate-500 truncate">${UI.formatDate(p.payment_date)} • ${UI.paymentMethodLabel(p.payment_method)}</p>
                                            ${p.notes ? `<p class="text-xs text-gray-400 dark:text-slate-500 mt-0.5 truncate">${p.notes}</p>` : ''}
                                        </div>
                                        <div class="flex items-center gap-1 flex-shrink-0">
                                            <button onclick="event.stopPropagation(); PrintManager.openReceiptPdf(${p.id})" class="btn btn-ghost btn-sm" title="Pré-visualizar recibo em PDF">
                                                <i data-lucide="eye" class="w-4 h-4"></i>
                                            </button>
                                            <button onclick="event.stopPropagation(); LoanDetailPage.generateReceipt(${p.id})" class="btn btn-ghost btn-sm" title="Abrir recibo">
                                                <i data-lucide="file-text" class="w-4 h-4"></i>
                                            </button>
                                            <button onclick="event.stopPropagation(); WhatsAppCollection.open({paymentId: ${p.id}})" class="btn btn-ghost btn-sm text-green-600" title="Enviar recibo no WhatsApp">
                                                <i data-lucide="message-circle" class="w-4 h-4"></i>
                                            </button>
                                            <button onclick="event.stopPropagation(); LoanDetailPage.showVoidPaymentModal(${p.id}, ${Number(p.amount || 0)})" class="btn btn-ghost btn-sm text-red-500" title="Estornar pagamento">
                                                <i data-lucide="undo-2" class="w-4 h-4"></i>
                                            </button>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        `}
                    </div>

                    <!-- Informações do contrato -->
                    <div class="glass-card p-5">
                        <h4 class="font-bold text-gray-800 dark:text-white mb-3 flex items-center gap-2">
                            <i data-lucide="info" class="w-5 h-5 text-blue-500"></i> Informações do contrato
                        </h4>
                        <div class="space-y-2 text-sm">
                            <div class="flex justify-between"><span class="text-gray-500 dark:text-slate-400">Cliente</span><a onclick="App.navigate('client_detail', {id:'${loan.client_id}'})" class="text-blue-600 dark:text-blue-400 cursor-pointer hover:underline">${loan.first_name} ${loan.last_name}</a></div>
                            <div class="flex justify-between"><span class="text-gray-500 dark:text-slate-400">Tipo de juros</span><span class="font-medium">${loan.interest_type === 'fixed' ? 'Taxa fixa' : 'Saldo decrescente'}</span></div>
                            <div class="flex justify-between"><span class="text-gray-500 dark:text-slate-400">Frequência</span><span class="font-medium">${({monthly:'Mensal',biweekly:'Quinzenal',weekly:'Semanal',daily:'Diária'})[loan.repayment_frequency || 'monthly'] || loan.repayment_frequency}</span></div>
                            <div class="flex justify-between"><span class="text-gray-500 dark:text-slate-400">Parcela</span><span class="font-medium">${UI.formatCurrency(loan.installment_amount || loan.monthly_payment)}</span></div>
                            <div class="flex justify-between"><span class="text-gray-500 dark:text-slate-400">Taxa de cadastro</span><span class="font-medium">${UI.formatCurrency(loan.processing_fee || 0)}</span></div>
                            <div class="flex justify-between"><span class="text-gray-500 dark:text-slate-400">Seguro</span><span class="font-medium">${UI.formatCurrency(loan.insurance_fee || 0)}</span></div>
                            <div class="flex items-center justify-between gap-3"><span class="text-gray-500 dark:text-slate-400">Cobrador</span><select class="input select text-xs max-w-[180px]" onchange="LoanDetailPage.assignCollector(this.value)"><option value="">Sem cobrador</option>${(collectors || []).map(c => `<option value="${c.id}" ${loan.collector_id === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
                            <div class="flex justify-between"><span class="text-gray-500 dark:text-slate-400">Início</span><span class="font-medium">${UI.formatDate(loan.start_date)}</span></div>
                            <div class="flex justify-between"><span class="text-gray-500 dark:text-slate-400">Criado em</span><span class="font-medium">${UI.formatDate(loan.created_at)}</span></div>
                        </div>
                    </div>

                    <div class="glass-card p-5">
                        <div class="flex items-center justify-between mb-3">
                            <h4 class="font-bold flex items-center gap-2"><i data-lucide="users-round" class="w-5 h-5 text-purple-500"></i> Fiadores</h4>
                            <button onclick="LoanDetailPage.showGuarantorForm()" class="btn btn-sm btn-ghost"><i data-lucide="plus" class="w-4 h-4"></i> Adicionar</button>
                        </div>
                        ${(loan.guarantors || []).length ? `<div class="space-y-2">${loan.guarantors.map(g => `
                            <div class="p-3 rounded-xl" style="background:var(--surface-2);">
                                <div class="flex justify-between gap-2">
                                    <div class="min-w-0"><p class="font-semibold text-sm">${g.name}</p><p class="text-xs" style="color:var(--text-tertiary)">${g.relation || 'Parentesco não informado'} · ${g.contact || 'Sem telefone'}</p>${g.id_number ? `<p class="text-xs mt-1">Documento: ${g.id_number}</p>` : ''}</div>
                                    <div class="flex gap-1">
                                        <button onclick="LoanDetailPage.showGuarantorForm(${g.id})" class="btn btn-sm btn-ghost" title="Editar fiador"><i data-lucide="edit-2" class="w-4 h-4"></i></button>
                                        <button onclick="LoanDetailPage.showGuarantorSignature(${g.id})" class="btn btn-sm btn-ghost" title="${g.signature_path ? 'Trocar assinatura' : 'Adicionar assinatura'}"><i data-lucide="pen-line" class="w-4 h-4 ${g.signature_path ? 'text-green-500' : ''}"></i></button>
                                        <button onclick="LoanDetailPage.deleteGuarantor(${g.id})" class="btn btn-sm btn-ghost text-red-500"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                                    </div>
                                </div>
                            </div>`).join('')}</div>` : `<p class="text-sm text-center py-3" style="color:var(--text-tertiary)">Nenhum fiador cadastrado</p>`}
                    </div>

                    <div class="glass-card p-5">
                        <div class="flex items-center justify-between mb-3">
                            <h4 class="font-bold flex items-center gap-2"><i data-lucide="gem" class="w-5 h-5 text-amber-500"></i> Garantias</h4>
                            <button onclick="LoanDetailPage.showCollateralForm()" class="btn btn-sm btn-ghost"><i data-lucide="plus" class="w-4 h-4"></i> Adicionar</button>
                        </div>
                        ${(loan.collateral || []).length ? `<div class="space-y-2">${loan.collateral.map(item => `
                            <div class="p-3 rounded-xl" style="background:var(--surface-2);">
                                <div class="flex justify-between gap-2">
                                    <div class="min-w-0"><p class="font-semibold text-sm">${item.description}</p><p class="text-xs capitalize" style="color:var(--text-tertiary)">${({vehicle:'Veículo',real_estate:'Imóvel',equipment:'Equipamento',jewelry:'Joia',electronics:'Eletrônico',other:'Outro'})[item.collateral_type] || item.collateral_type} · ${UI.formatCurrency(item.estimated_value || 0)}</p>${item.plate_number || item.serial_number ? `<p class="text-xs mt-1">${item.plate_number || item.serial_number}</p>` : ''}</div>
                                    <div class="flex gap-1"><button onclick="LoanDetailPage.showCollateralForm(${item.id})" class="btn btn-sm btn-ghost"><i data-lucide="edit-2" class="w-4 h-4"></i></button><button onclick="LoanDetailPage.deleteCollateral(${item.id})" class="btn btn-sm btn-ghost text-red-500"><i data-lucide="trash-2" class="w-4 h-4"></i></button></div>
                                </div>
                                <select class="input select mt-2 text-xs" onchange="LoanDetailPage.setCollateralStatus(${item.id}, this.value)">
                                    ${['pledged','released','seized','sold'].map(status => `<option value="${status}" ${item.status === status ? 'selected' : ''}>${({pledged:'Em garantia',released:'Liberada',seized:'Retomada',sold:'Vendida'})[status] || status}</option>`).join('')}
                                </select>
                            </div>`).join('')}</div>` : `<p class="text-sm text-center py-3" style="color:var(--text-tertiary)">Nenhuma garantia cadastrada</p>`}
                    </div>
                </div>
            </div>
        `;
        lucide.createIcons();
    },

    showGuarantorForm(id = null) {
        const guarantor = id ? (this.loan?.guarantors || []).find(item => item.id === id) : null;
        UI.showModal(guarantor ? 'Editar fiador' : 'Adicionar fiador', `
            <form onsubmit="LoanDetailPage.submitGuarantor(event, ${id || 'null'})" class="space-y-4">
                <div class="grid grid-cols-2 gap-3">
                    <div><label class="text-sm font-medium mb-1 block">Nome completo *</label><input name="name" class="input" required value="${guarantor?.name || ''}"></div>
                    <div><label class="text-sm font-medium mb-1 block">Telefone</label><input name="contact" class="input" type="tel" value="${guarantor?.contact || ''}"></div>
                    <div><label class="text-sm font-medium mb-1 block">Parentesco</label><input name="relation" class="input" placeholder="Cônjuge, pai/mãe, colega…" value="${guarantor?.relation || ''}"></div>
                    <div><label class="text-sm font-medium mb-1 block">Documento</label><input name="id_number" class="input" value="${guarantor?.id_number || ''}"></div>
                </div>
                <div><label class="text-sm font-medium mb-1 block">Endereço</label><input name="address" class="input" value="${guarantor?.address || ''}"></div>
                <div><label class="text-sm font-medium mb-1 block">Observações</label><textarea name="notes" class="input" rows="2">${guarantor?.notes || ''}</textarea></div>
                <div class="flex justify-end gap-2"><button type="button" onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button><button class="btn btn-primary">${guarantor ? 'Salvar alterações' : 'Adicionar fiador'}</button></div>
            </form>`, { width: 'max-w-xl' });
    },

    async submitGuarantor(event, id = null) {
        event.preventDefault();
        const form = event.target;
        const data = {
            name: form.name.value, contact: form.contact.value, relation: form.relation.value,
            id_number: form.id_number.value, address: form.address.value, notes: form.notes.value,
        };
        const result = id ? await App.api('update_guarantor', id, data) : await App.api('add_guarantor', this.loanId, data);
        if (!result?.success) return UI.toast(result?.error || 'Não foi possível salvar o fiador.', 'error');
        UI.closeModal();
        UI.toast('Fiador salvo.', 'success');
        await this.render(this.loanId);
    },

    deleteGuarantor(id) {
        UI.confirm('Excluir este fiador?', async () => {
            const result = await App.api('delete_guarantor', id);
            if (!result?.success) return UI.toast(result?.error || 'Não foi possível excluir o fiador.', 'error');
            UI.toast('Fiador excluído.', 'success');
            await this.render(this.loanId);
        });
    },

    showGuarantorSignature(id) {
        UI.showModal('Assinatura do fiador', `
            <div class="space-y-3">
                <p class="text-xs" style="color:var(--text-tertiary)">Assine dentro da caixa com o mouse, trackpad ou dedo na tela.</p>
                <canvas id="guarantor-signature-canvas" width="720" height="260" class="w-full rounded-xl bg-white" style="border:1px solid var(--border); touch-action:none;"></canvas>
                <div class="flex justify-between"><button onclick="LoanDetailPage.clearGuarantorSignature()" class="btn btn-ghost">Limpar</button><div class="flex gap-2"><button onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button><button onclick="LoanDetailPage.saveGuarantorSignature(${id})" class="btn btn-primary">Salvar assinatura</button></div></div>
            </div>`, { width: 'max-w-2xl' });
        setTimeout(() => {
            const canvas = document.getElementById('guarantor-signature-canvas');
            if (!canvas) return;
            const ctx = canvas.getContext('2d');
            ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.strokeStyle = '#111827';
            let drawing = false;
            const point = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX-r.left)*canvas.width/r.width, (e.clientY-r.top)*canvas.height/r.height]; };
            canvas.addEventListener('pointerdown', e => { drawing = true; const [x,y]=point(e); ctx.beginPath(); ctx.moveTo(x,y); canvas.setPointerCapture(e.pointerId); });
            canvas.addEventListener('pointermove', e => { if (!drawing) return; const [x,y]=point(e); ctx.lineTo(x,y); ctx.stroke(); });
            canvas.addEventListener('pointerup', () => { drawing = false; });
            canvas.addEventListener('pointercancel', () => { drawing = false; });
        }, 50);
    },

    clearGuarantorSignature() {
        const canvas = document.getElementById('guarantor-signature-canvas');
        canvas?.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    },

    async saveGuarantorSignature(id) {
        const canvas = document.getElementById('guarantor-signature-canvas');
        if (!canvas) return;
        const result = await App.api('save_guarantor_signature', id, canvas.toDataURL('image/png'));
        if (!result?.success) return UI.toast(result?.error || 'Não foi possível salvar a assinatura.', 'error');
        UI.closeModal(); UI.toast('Assinatura salva.', 'success'); await this.render(this.loanId);
    },

    showCollateralForm(id = null) {
        const item = id ? (this.loan?.collateral || []).find(value => value.id === id) : null;
        UI.showModal(item ? 'Editar garantia' : 'Adicionar garantia', `
            <form onsubmit="LoanDetailPage.submitCollateral(event, ${id || 'null'})" class="space-y-4">
                <div><label class="text-sm font-medium mb-1 block">Descrição *</label><input name="description" class="input" required placeholder="Veículo, imóvel, equipamento…" value="${item?.description || ''}"></div>
                <div class="grid grid-cols-2 gap-3">
                    <div><label class="text-sm font-medium mb-1 block">Tipo</label><select name="collateral_type" class="input select">${[['vehicle','Veículo'],['real_estate','Imóvel'],['equipment','Equipamento'],['jewelry','Joia'],['electronics','Eletrônico'],['other','Outro']].map(([value,label]) => `<option value="${value}" ${item?.collateral_type === value ? 'selected' : ''}>${label}</option>`).join('')}</select></div>
                    <div><label class="text-sm font-medium mb-1 block">Valor estimado</label><input name="estimated_value" type="number" min="0" step="0.01" class="input" value="${item?.estimated_value || ''}"></div>
                    <div><label class="text-sm font-medium mb-1 block">Número de série / documento</label><input name="serial_number" class="input" value="${item?.serial_number || ''}"></div>
                    <div><label class="text-sm font-medium mb-1 block">Placa</label><input name="plate_number" class="input" value="${item?.plate_number || ''}"></div>
                </div>
                <div><label class="text-sm font-medium mb-1 block">Observações</label><textarea name="notes" class="input" rows="2">${item?.notes || ''}</textarea></div>
                <div class="flex justify-end gap-2"><button type="button" onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button><button class="btn btn-primary">${item ? 'Salvar alterações' : 'Adicionar garantia'}</button></div>
            </form>`, { width: 'max-w-xl' });
    },

    async submitCollateral(event, id = null) {
        event.preventDefault(); const form = event.target;
        const data = {
            description: form.description.value, collateral_type: form.collateral_type.value,
            estimated_value: parseFloat(form.estimated_value.value) || 0,
            serial_number: form.serial_number.value, plate_number: form.plate_number.value,
            notes: form.notes.value,
        };
        const result = id ? await App.api('update_collateral', id, data) : await App.api('add_collateral', this.loanId, data);
        if (!result?.success) return UI.toast(result?.error || 'Não foi possível salvar a garantia.', 'error');
        UI.closeModal(); UI.toast('Garantia salva.', 'success'); await this.render(this.loanId);
    },

    async setCollateralStatus(id, status) {
        const result = await App.api('update_collateral', id, { status });
        if (!result?.success) UI.toast(result?.error || 'Não foi possível atualizar a garantia.', 'error');
        else UI.toast('Situação da garantia atualizada.', 'success');
    },

    async assignCollector(collectorId) {
        const result = await App.api('assign_loan_collector', this.loanId, collectorId || null);
        if (!result?.success) return UI.toast(result?.error || 'Não foi possível atribuir o cobrador.', 'error');
        UI.toast('Cobrador atualizado.', 'success');
    },

    deleteCollateral(id) {
        UI.confirm('Excluir esta garantia?', async () => {
            const result = await App.api('delete_collateral', id);
            if (!result?.success) return UI.toast(result?.error || 'Não foi possível excluir a garantia.', 'error');
            UI.toast('Garantia excluída.', 'success'); await this.render(this.loanId);
        });
    },

    showPaymentForm() {
        const today = new Date().toISOString().split('T')[0];
        const outstanding = Math.max(0, this.loan?.remaining || 0);
        const suggested = Math.min(this.loan?.installment_amount || this.loan?.monthly_payment || outstanding, outstanding);
        UI.showModal('Registrar pagamento', `
            <form onsubmit="LoanDetailPage.submitPayment(event)" class="space-y-4">
                <div>
                    <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Valor (${UI.currencyCode()}) *</label>
                    <input name="amount" type="number" class="input" required min="0.01" max="${outstanding}" step="0.01"
                           value="${suggested || ''}" placeholder="Informe o valor">
                    <p class="text-xs mt-1" style="color:var(--text-tertiary)">Saldo em aberto: ${UI.formatCurrency(outstanding)}</p>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Data do pagamento *</label>
                        <input name="payment_date" type="date" class="input" required value="${today}">
                    </div>
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Forma de pagamento *</label>
                        <select name="method" class="input select" required>
                            ${UI.paymentMethodOptions('cash')}
                        </select>
                    </div>
                </div>
                <div>
                    <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Observações</label>
                    <input name="notes" class="input" placeholder="Observações (opcional)">
                </div>
                <div class="flex gap-3 justify-end pt-2">
                    <button type="button" onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button>
                    <button type="submit" class="btn btn-success"><i data-lucide="check" class="w-4 h-4"></i> Registrar pagamento</button>
                </div>
            </form>
        `, { width: 'max-w-md' });
    },

    async submitPayment(e) {
        e.preventDefault();
        const form = e.target;
        const result = await App.api('record_payment',
            this.loanId,
            parseFloat(form.amount.value),
            form.method.value,
            form.payment_date.value,
            form.notes.value
        );
        if (result && result.success === false) {
            UI.toast(result.error || 'Não foi possível registrar o pagamento.', 'error');
            return;
        }
        UI.closeModal();
        UI.toast('Pagamento registrado!', 'success');
        this.render(this.loanId);
    },

    showVoidPaymentModal(paymentId, amount) {
        UI.showModal('Estornar pagamento', `
            <div class="space-y-4">
                <div class="p-3 rounded-xl" style="background:rgba(255,59,48,0.06); border:1px solid rgba(255,59,48,0.2);">
                    <p class="text-sm font-semibold" style="color:var(--apple-red)">Isto retira ${UI.formatCurrency(amount)} dos totais do contrato, sem apagar o registro do recibo.</p>
                    <p class="text-xs mt-1" style="color:var(--text-secondary)">Use só para erro de lançamento ou pagamento cancelado.</p>
                </div>
                <div>
                    <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Motivo *</label>
                    <input id="void-payment-reason" class="input" placeholder="Exemplo: lançamento duplicado" autocomplete="off">
                </div>
                <div class="flex gap-3 justify-end pt-2">
                    <button type="button" onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button>
                    <button onclick="LoanDetailPage.submitVoidPayment(${paymentId})" class="btn btn-danger">
                        <i data-lucide="undo-2" class="w-4 h-4"></i> Estornar pagamento
                    </button>
                </div>
            </div>
        `, { width: 'max-w-md' });
        lucide.createIcons();
        setTimeout(() => document.getElementById('void-payment-reason')?.focus(), 100);
    },

    async submitVoidPayment(paymentId) {
        const reason = document.getElementById('void-payment-reason')?.value?.trim() || '';
        if (reason.length < 3) {
            UI.toast('Informe o motivo.', 'warning');
            return;
        }
        const result = await App.api('void_payment', paymentId, reason);
        if (result && result.success) {
            UI.closeModal();
            UI.toast('Pagamento estornado.', 'success');
            await App.refreshAlertsBadge();
            this.render(this.loanId);
        } else {
            UI.toast(result?.error || 'Não foi possível estornar o pagamento.', 'error');
        }
    },

    async generateContract() {
        UI.toast('Gerando contrato em PDF…', 'info');
        const result = await App.api('generate_contract', this.loanId);
        if (result.success) {
            UI.toast('Contrato em PDF aberto e salvo como ' + result.filename, 'success');
        } else {
            UI.toast('Erro no PDF: ' + result.error, 'error');
        }
    },

    async generateReceipt(paymentId) {
        UI.toast('Gerando recibo…', 'info');
        const result = await App.api('generate_receipt', paymentId);
        if (result.success) {
            UI.toast('Recibo em PDF aberto e salvo como ' + result.filename, 'success');
        } else {
            UI.toast('Erro no PDF: ' + result.error, 'error');
        }
    },

    markDefaulted() {
        UI.confirm('Tem certeza de que quer marcar este contrato como inadimplente?', async () => {
            await App.api('update_loan_status', LoanDetailPage.loanId, 'defaulted');
            UI.toast('Contrato marcado como inadimplente', 'warning');
            LoanDetailPage.render(LoanDetailPage.loanId);
        });
    },

    showExtendForm() {
        UI.showModal('Prorrogar prazo Term', `
            <div class="space-y-4">
                <div class="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800/30">
                    <p class="text-sm text-blue-700 dark:text-blue-400">
                        <i data-lucide="info" class="w-4 h-4 inline mr-1"></i>
                        Espalha o saldo restante em mais parcelas. O total contratado e os juros não aumentam.
                    </p>
                </div>
                <form onsubmit="LoanDetailPage.submitExtend(event)" class="space-y-4">
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Meses adicionais *</label>
                        <input name="months" type="number" class="input" required min="1" max="60" value="3" placeholder="3">
                    </div>
                    <div class="flex gap-3 justify-end pt-2">
                        <button type="button" onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button>
                        <button type="submit" class="btn btn-primary">
                            <i data-lucide="plus-circle" class="w-4 h-4"></i> Prorrogar prazo
                        </button>
                    </div>
                </form>
            </div>
        `, { width: 'max-w-sm' });
        setTimeout(() => lucide.createIcons(), 50);
    },

    async submitExtend(e) {
        e.preventDefault();
        const months = parseInt(e.target.months.value);
        UI.toast('Prorrogando o prazo…', 'info');
        const result = await App.api('extend_loan', this.loanId, months);
        if (result && result.success) {
            UI.closeModal();
            UI.toast(`Prazo prorrogado para ${result.new_term} meses. Nova parcela: ${UI.formatCurrency(result.new_monthly_payment)}.`, 'success');
            this.render(this.loanId);
        } else {
            UI.toast(result?.error || 'Não foi possível prorrogar o prazo.', 'error');
        }
    },

    printPage() {
        // Usa o gerenciador de impressão
        PrintManager.printLoanDetail(this.loanId);
    }
};
