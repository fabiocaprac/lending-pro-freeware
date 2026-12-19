/**
 * Prazo Certo — Página de ajustes
 * Dados da empresa com logotipo, padrões do contrato, exportação, backup e sincronização com o Google Drive.
 */
const SettingsPage = {
    async render() {
        const content = document.getElementById('page-content');
        const settings = await App.api('get_settings');
        const appInfo = await App.api('get_app_info');
        const logo = await App.api('get_logo_base64');
        const restrictedDemo = App.isDemoOnly && App.isDemoMode;
        const backupInfo = restrictedDemo ? null : await App.api('get_backup_info');
        const backups = restrictedDemo ? [] : await App.api('get_backups_list');
        const driveSetup = restrictedDemo ? false : await App.api('is_drive_setup');
        const profiles = restrictedDemo ? [] : await App.api('get_profiles');
        const collectors = restrictedDemo ? [] : await App.api('get_collectors', false);
        const collectionTemplates = await App.api('get_collection_templates');
        this.collectionTemplates = collectionTemplates || [];
        this.collectors = collectors;
        const activeProfile = profiles.find(p => p.is_active) || profiles[0] || {};

        content.innerHTML = `
            <div class="max-w-3xl mx-auto space-y-6">

                ${!restrictedDemo ? `
                <!-- ═══ Perfis ═══ -->
                <div class="glass-card p-6">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="text-base font-semibold flex items-center gap-2" style="color:var(--text-primary)">
                            <i data-lucide="users-round" class="w-4 h-4" style="color:var(--accent)"></i> Perfis
                        </h3>
                        <button onclick="SettingsPage.showCreateProfileModal()" class="btn btn-primary btn-sm">
                            <i data-lucide="plus" class="w-3.5 h-3.5"></i> Novo perfil
                        </button>
                    </div>

                    <!-- Selo do perfil ativo -->
                    <div class="flex items-center gap-3 mb-4 px-4 py-3 rounded-xl" style="background:var(--surface-2); border:0.5px solid var(--surface-1);">
                        <div class="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                             style="background:${activeProfile.color || 'var(--accent)'}20;">
                            <i data-lucide="shield-check" class="w-5 h-5" style="color:${activeProfile.color || 'var(--accent)'}"></i>
                        </div>
                        <div class="flex-1 min-w-0">
                            <p class="text-sm font-semibold truncate" style="color:var(--text-primary)">${activeProfile.name}</p>
                            <p class="text-xs" style="color:var(--text-tertiary)">${activeProfile.description || 'Perfil ativo'} · ${activeProfile.client_count || 0} clientes · ${activeProfile.loan_count || 0} contratos</p>
                        </div>
                        <span class="text-[10px] px-2 py-0.5 rounded-full font-bold tracking-wider"
                              style="background:rgba(52,199,89,0.12); color:#1A8F3A;">ATIVO</span>
                    </div>

                    <!-- Lista de perfis -->
                    <div class="rounded-xl overflow-hidden" style="border:0.5px solid var(--surface-2);" id="profiles-list">
                        ${profiles.map((p, i) => `
                            <div class="flex items-center gap-3 px-4 py-3 ${i < profiles.length - 1 ? '' : ''}"
                                 style="background:var(--surface-0); ${i < profiles.length - 1 ? 'border-bottom:0.5px solid var(--surface-2);' : ''}">
                                <div class="w-3 h-3 rounded-full flex-shrink-0" style="background:${p.color || '#007AFF'}"></div>
                                <div class="flex-1 min-w-0">
                                    <p class="text-sm font-medium truncate" style="color:var(--text-primary)">${p.name}</p>
                                    <p class="text-[11px]" style="color:var(--text-tertiary)">
                                        ${p.client_count || 0} clientes · ${p.loan_count || 0} contratos · ${p.size ? (p.size / 1024).toFixed(0) + ' KB' : '—'}
                                    </p>
                                </div>
                                <div class="flex items-center gap-1.5">
                                    ${p.is_active ? `
                                        <span class="text-[10px] px-1.5 py-0.5 rounded font-semibold"
                                              style="background:rgba(52,199,89,0.12); color:#1A8F3A;">✓</span>
                                    ` : `
                                        <button onclick="SettingsPage.switchProfile('${p.id}')" class="btn btn-ghost btn-sm text-xs" title="Trocar para este perfil">
                                            <i data-lucide="arrow-right-left" class="w-3 h-3"></i> Trocar
                                        </button>
                                    `}
                                    <button onclick="SettingsPage.showEditProfileModal('${p.id}')" class="btn btn-icon btn-ghost btn-sm" title="Editar">
                                        <i data-lucide="pencil" class="w-3 h-3" style="color:var(--text-tertiary)"></i>
                                    </button>
                                    ${p.id !== 'default' ? `
                                        <button onclick="SettingsPage.deleteProfile('${p.id}', '${p.name.replace(/'/g, "\\'")}')" class="btn btn-icon btn-ghost btn-sm" title="Excluir">
                                            <i data-lucide="trash-2" class="w-3 h-3" style="color:var(--apple-red)"></i>
                                        </button>
                                    ` : ''}
                                </div>
                            </div>
                        `).join('')}
                    </div>

                    <!-- Segurança e zerar perfil -->
                    <div class="mt-4 pt-3 space-y-3" style="border-top:0.5px solid var(--surface-2);">

                        <!-- Linha da senha -->
                        <div class="rounded-xl overflow-hidden" style="border:0.5px solid var(--surface-2);">
                            <div class="flex items-center justify-between px-4 py-3" style="background:var(--surface-0);">
                                <div class="flex items-center gap-3">
                                    <div class="w-8 h-8 rounded-lg flex items-center justify-center"
                                         style="background:#b7791f;">
                                        <i data-lucide="lock" class="w-4 h-4 text-white"></i>
                                    </div>
                                    <div>
                                        <p class="text-sm font-medium" style="color:var(--text-primary)">Senha do perfil</p>
                                        <p class="text-xs" style="color:var(--text-tertiary)">Protege zerar, excluir e trocar de perfil</p>
                                    </div>
                                </div>
                                <div class="flex items-center gap-2">
                                    <button onclick="SettingsPage.showPasswordSetup()" class="btn btn-ghost btn-sm" title="Configurar a senha"
                                            id="password-config-btn" style="display:none">
                                        <i data-lucide="settings" class="w-3.5 h-3.5" style="color:var(--accent)"></i>
                                    </button>
                                    <label class="apple-toggle">
                                        <input type="checkbox" id="password-toggle" onchange="SettingsPage.togglePassword(this.checked)">
                                        <div class="apple-toggle-track"></div>
                                    </label>
                                </div>
                            </div>
                            <div class="flex items-center justify-between px-4 py-3"
                                 style="background:var(--surface-0); border-top:0.5px solid var(--surface-2);">
                                <div class="flex items-center gap-3">
                                    <div class="w-8 h-8 rounded-lg flex items-center justify-center"
                                         style="background:#1769aa;">
                                        <i data-lucide="log-in" class="w-4 h-4 text-white"></i>
                                    </div>
                                    <div>
                                        <p class="text-sm font-medium" style="color:var(--text-primary)">Login ao abrir</p>
                                        <p class="text-xs" style="color:var(--text-tertiary)">Pede senha ao abrir este perfil</p>
                                    </div>
                                </div>
                                <label class="apple-toggle" title="Exige senha do perfil">
                                    <input type="checkbox" id="startup-login-toggle"
                                           onchange="SettingsPage.toggleStartupLogin(this.checked)">
                                    <div class="apple-toggle-track"></div>
                                </label>
                            </div>
                        </div>

                        <!-- Botão de zerar -->
                        <button onclick="SettingsPage.resetProfileData()" class="btn btn-sm flex items-center gap-1.5"
                                style="background:rgba(255,59,48,0.08); color:var(--apple-red); border:1px solid rgba(255,59,48,0.2);">
                            <i data-lucide="rotate-ccw" class="w-3.5 h-3.5"></i>
                            Zerar perfil atual (apagar dados)
                        </button>
                        <p class="text-[11px]" style="color:var(--text-tertiary)">
                            Atenção: isso apaga todos os dados de <strong>${activeProfile.name}</strong>. Um backup é criado antes. Digite <code style="background:var(--surface-2); padding:1px 4px; border-radius:4px;">RESET</code> para confirmar.
                        </p>
                    </div>
                </div>` : ''}

                <!-- Dados da empresa + Logo -->
                <div class="glass-card p-6">
                    <h3 class="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                        <i data-lucide="building-2" class="w-5 h-5 text-blue-500"></i> Dados da empresa
                    </h3>
                    <form id="company-form" onsubmit="SettingsPage.saveCompany(event)" class="space-y-4">
                        <!-- Envio do logotipo -->
                        <div class="flex items-start gap-5 p-4 bg-gray-50 dark:bg-slate-800/50 rounded-xl">
                            ${(() => {
                const sz = localStorage.getItem('ph-logo-size') || 'M';
                const sizes = { S: 'w-20 h-20', M: 'w-28 h-28', L: 'w-36 h-36' };
                const cls = sizes[sz] || sizes.M;
                return `
                                <div id="logo-preview-container"
                                     class="${cls} rounded-2xl border-2 border-dashed border-gray-300 dark:border-slate-600
                                            flex items-center justify-center overflow-hidden cursor-pointer
                                            hover:border-blue-400 transition flex-shrink-0"
                                     onclick="document.getElementById('logo-input').click()" >
                                    ${logo
                        ? `<img src="${logo}" class="w-full h-full object-cover rounded-2xl" id="logo-preview">`
                        : `<i data-lucide="image-plus" class="w-8 h-8 text-gray-400" id="logo-placeholder"></i>`
                    }
                                </div>`;
            })()}
                            <div class="min-w-0 flex-1">
                                <p class="font-semibold text-sm text-gray-700 dark:text-slate-300 mb-1">Logotipo</p>
                                <p class="text-xs text-gray-400 dark:text-slate-500 mb-3">Use uma imagem quadrada. Aparece na barra e nos PDFs.</p>
                                <!-- Escolha do tamanho -->
                                <div class="flex items-center gap-2 mb-3">
                                    <span class="text-xs text-gray-500 dark:text-slate-400 font-medium">Tamanho:</span>
                                    ${['S', 'M', 'L'].map(s => `
                                        <button type="button" id="logo-size-${s}"
                                            onclick="SettingsPage.setLogoSize('${s}')"
                                            class="w-7 h-7 rounded-lg text-xs font-bold transition border-2
                                                ${(localStorage.getItem('ph-logo-size') || 'M') === s
                    ? 'bg-blue-500 text-white border-blue-500'
                    : 'bg-white dark:bg-slate-800 text-gray-500 border-gray-200 dark:border-slate-600 hover:border-blue-400'}">${{ S: 'P', M: 'M', L: 'G' }[s]}</button>
                                    `).join('')}
                                </div>
                                <input type="file" id="logo-input" class="hidden" accept="image/*" onchange="SettingsPage.uploadLogo(event)">
                                <button type="button" onclick="document.getElementById('logo-input').click()" class="btn btn-ghost btn-sm">
                                    <i data-lucide="upload" class="w-3 h-3"></i> Enviar logo
                                </button>
                            </div>
                        </div>

                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Nome da empresa</label>
                                <input name="company_name" class="input" value="${settings.company_name || 'Prazo Certo'}">
                            </div>
                            <div>
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Telefone</label>
                                <input name="company_phone" type="tel" class="input" placeholder="(11) 98765-4321" value="${settings.company_phone || ''}">
                            </div>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">E-mail / contato</label>
                                <input name="company_contact" class="input" placeholder="E-mail da loja" value="${settings.company_contact || ''}">
                            </div>
                            <div>
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Moeda</label>
                                <select name="currency" class="input select">
                                    ${['BRL','USD','EUR','GBP','CHF','CAD','AUD','NZD','JPY','SGD','HKD','AED','SAR','INR','THB','MYR','IDR','VND','KRW','ZAR','MXN','PHP'].map(code =>
                                        `<option value="${code}" ${(settings.currency || 'BRL') === code ? 'selected' : ''}>${code === 'BRL' ? 'BRL (R$)' : code}</option>`
                                    ).join('')}
                                </select>
                            </div>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Idioma</label>
                                <select name="language" class="input select">
                                    <option value="pt-BR" selected>Português (Brasil)</option>
                                </select>
                            </div>
                            <div>
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Endereço</label>
                                <input name="company_address" class="input" value="${settings.company_address || ''}">
                            </div>
                        </div>
                        <button type="submit" class="btn btn-primary btn-sm"><i data-lucide="save" class="w-4 h-4"></i> Salvar dados da empresa</button>
                    </form>
                </div>

                <!-- Juros padrão e comissão -->
                <div class="glass-card p-6">
                    <h3 class="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                        <i data-lucide="sliders" class="w-5 h-5 text-purple-500"></i> Juros padrão e comissão
                    </h3>
                    <form id="defaults-form" onsubmit="SettingsPage.saveLoanDefaults(event)" class="space-y-4">
                        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div>
                            <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Juros mensais padrão (%)</label>
                                <input name="default_interest_rate" type="number" class="input" step="0.01" min="0" inputmode="decimal"
                                       value="${settings.default_interest_rate || '5.0'}">
                            </div>
                            <div>
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Tipo de juros</label>
                                <select name="default_interest_type" class="input select">
                                    <option value="fixed" ${settings.default_interest_type === 'fixed' ? 'selected' : ''}>Fixa</option>
                                    <option value="declining" ${settings.default_interest_type === 'declining' ? 'selected' : ''}>Saldo decrescente</option>
                                </select>
                            </div>
                            <div>
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Tipo de comissão</label>
                                <select name="commission_type" class="input select" onchange="SettingsPage.toggleCommissionField(this.value)">
                                    <option value="percentage" ${(settings.commission_type || 'percentage') === 'percentage' ? 'selected' : ''}>% do principal</option>
                                    <option value="fixed_amount" ${settings.commission_type === 'fixed_amount' ? 'selected' : ''}>Valor fixo (${UI.currencyCode()})</option>
                                </select>
                            </div>
                        </div>
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div id="commission-rate-field" class="${settings.commission_type === 'fixed_amount' ? 'hidden' : ''}">
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Percentual de comissão (%)</label>
                                <input name="commission_rate" type="number" class="input" step="0.01" min="0" inputmode="decimal"
                                       value="${settings.commission_rate || '2.0'}">
                            </div>
                            <div id="commission-amount-field" class="${settings.commission_type !== 'fixed_amount' ? 'hidden' : ''}">
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Valor da comissão (${UI.currencyCode()})</label>
                                <input name="commission_amount" type="number" class="input" step="0.01" min="0" inputmode="decimal"
                                       value="${settings.commission_amount || '500'}">
                            </div>
                        </div>

                        <!-- Bônus de indicação -->
                        <div class="p-4 rounded-xl border border-dashed border-amber-200 dark:border-amber-800/40 bg-amber-50/40 dark:bg-amber-900/10">
                            <div class="flex items-center justify-between mb-3">
                                <div class="flex items-center gap-2">
                                    <div class="w-7 h-7 rounded-lg flex items-center justify-center" style="background:#b7791f;">
                                        <i data-lucide="gift" class="w-4 h-4 text-white"></i>
                                    </div>
                                    <div>
                                        <p class="text-sm font-semibold text-gray-800 dark:text-white">Bônus de indicação (${UI.currencyCode()})</p>
                                        <p class="text-xs text-gray-400 dark:text-slate-500">Bônus pago ao cliente que indica um novo tomador</p>
                                    </div>
                                </div>
                                <label class="apple-toggle">
                                    <input type="checkbox" name="referral_bonus_enabled" id="referral-bonus-toggle"
                                           ${settings.referral_bonus_enabled === 'true' ? 'checked' : ''}
                                           onchange="SettingsPage.toggleReferralBonus(this.checked)">
                                    <div class="apple-toggle-track"></div>
                                </label>
                            </div>
                            <div id="referral-bonus-fields" class="${settings.referral_bonus_enabled === 'true' ? '' : 'hidden'} space-y-3">
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <div>
                                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Valor do bônus (${UI.currencyCode()})</label>
                                        <div class="flex rounded-xl overflow-hidden border border-gray-200 dark:border-slate-700 focus-within:ring-2 focus-within:ring-amber-400/40 transition">
                                            <span class="flex items-center px-3 bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-slate-300 font-semibold text-sm border-r border-gray-200 dark:border-slate-600 flex-shrink-0">
                                                ${UI.currencyCode()}
                                            </span>
                                            <input name="referral_bonus_amount" type="number" class="flex-1 px-3 py-2 bg-transparent text-gray-800 dark:text-white text-sm outline-none" 
                                                   step="0.01" min="0" inputmode="decimal" placeholder="500"
                                                   value="${settings.referral_bonus_amount || '500'}">
                                        </div>
                                    </div>
                                    <div>
                                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Quando pagar o bônus</label>
                                        <select name="referral_bonus_trigger" class="input select">
                                            <option value="on_loan_creation" ${(settings.referral_bonus_trigger || 'on_loan_creation') === 'on_loan_creation' ? 'selected' : ''}>Quando o novo contrato é criado</option>
                                            <option value="on_first_payment" ${settings.referral_bonus_trigger === 'on_first_payment' ? 'selected' : ''}>Depois do 1º pagamento do novo contrato</option>
                                            <option value="on_loan_completion" ${settings.referral_bonus_trigger === 'on_loan_completion' ? 'selected' : ''}>Quando o novo contrato é quitado</option>
                                        </select>
                                    </div>
                                </div>
                                <div class="p-2.5 rounded-lg bg-amber-100/60 dark:bg-amber-900/20 text-xs text-amber-700 dark:text-amber-300">
                                    <i data-lucide="info" class="w-3.5 h-3.5 inline mr-1"></i>
                                    O sistema de comissões de indicação registra esse bônus na aba <strong>Comissões</strong> automaticamente quando a condição escolhida acontece.
                                </div>
                            </div>
                        </div>

                        <div class="p-4 rounded-xl border border-dashed border-red-200 dark:border-red-800/40 bg-red-50/40 dark:bg-red-900/10">
                            <div class="flex items-center justify-between mb-3">
                                <div><p class="text-sm font-semibold">Multa automática de atraso</p><p class="text-xs text-gray-400">Uma multa por parcela atrasada depois da carência.</p></div>
                                <label class="apple-toggle"><input type="checkbox" name="auto_penalty_enabled" ${settings.auto_penalty_enabled === 'true' ? 'checked' : ''}><div class="apple-toggle-track"></div></label>
                            </div>
                            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div><label class="text-xs mb-1 block">Cálculo</label><select name="auto_penalty_type" class="input select"><option value="fixed" ${settings.auto_penalty_type !== 'percentage' ? 'selected' : ''}>Valor fixo</option><option value="percentage" ${settings.auto_penalty_type === 'percentage' ? 'selected' : ''}>% da parcela em aberto</option></select></div>
                                <div><label class="text-xs mb-1 block">Taxa / Valor</label><input name="auto_penalty_rate" type="number" min="0" step="0.01" class="input" value="${settings.auto_penalty_rate || '0'}"></div>
                                <div><label class="text-xs mb-1 block">Dias de carência</label><input name="auto_penalty_grace_days" type="number" min="0" max="365" class="input" value="${settings.auto_penalty_grace_days || '3'}"></div>
                                <div><label class="text-xs mb-1 block">Teto (% do principal)</label><input name="auto_penalty_max_pct" type="number" min="0" step="0.01" class="input" value="${settings.auto_penalty_max_pct || '0'}" title="0 significa sem teto"></div>
                            </div>
                        </div>

                        <button type="submit" class="btn btn-primary btn-sm"><i data-lucide="save" class="w-4 h-4"></i> Salvar padrões</button>
                    </form>
                </div>

                ${!restrictedDemo ? `<div class="glass-card p-6">
                    <div class="flex items-center justify-between mb-4"><div><h3 class="text-lg font-bold flex items-center gap-2"><i data-lucide="route" class="w-5 h-5 text-blue-500"></i> Cobradores</h3><p class="text-xs text-gray-400">Associe contratos e compare a cobrança.</p></div><button onclick="SettingsPage.showCollectorForm()" class="btn btn-primary btn-sm"><i data-lucide="plus" class="w-4 h-4"></i> Adicionar</button></div>
                    <div class="space-y-2">${collectors.length ? collectors.map(c => `<div class="flex items-center justify-between p-3 rounded-xl" style="background:var(--surface-2);"><div><p class="font-semibold text-sm">${c.name}${!c.active ? ' <span class="text-xs text-gray-400">(inativo)</span>' : ''}</p><p class="text-xs text-gray-400">${c.contact || 'Sem telefone'}</p></div><button onclick="SettingsPage.showCollectorFormById(${c.id})" class="btn btn-ghost btn-sm"><i data-lucide="edit-2" class="w-4 h-4"></i></button></div>`).join('') : '<p class="text-sm text-center text-gray-400 py-4">Nenhum cobrador cadastrado</p>'}</div>
                </div>` : ''}

                <!-- SMS legado: recolhido; a cobrança oficial é pelo WhatsApp -->
                <details class="glass-card p-6">
                    <summary class="text-base font-bold text-gray-800 dark:text-white cursor-pointer">
                        SMS (legado — não usado)
                    </summary>
                    <p class="text-sm text-gray-500 dark:text-slate-400 mb-4 mt-2">
                        Canal antigo, mantido só para compatibilidade. A cobrança
                        da loja é pelo <strong>WhatsApp</strong> (seção WhatsApp e Pix abaixo).
                    </p>

                    <!-- Provedores -->
                    <div class="rounded-xl overflow-hidden mb-4" style="border: 0.5px solid var(--surface-2);">
                        <!-- iPhone (sem configuração) -->
                        <div class="flex items-center gap-3 px-4 py-3" style="background:var(--surface-0); border-bottom: 0.5px solid var(--surface-2);">
                            <div class="w-8 h-8 rounded-lg flex items-center justify-center"
                                 style="background:#17845b;">
                                <i data-lucide="smartphone" class="w-4 h-4 text-white"></i>
                            </div>
                            <div class="flex-1">
                                <p class="text-sm font-medium" style="color:var(--text-primary)">iPhone (Apple Continuity)</p>
                                <p class="text-xs" style="color:var(--text-tertiary)">Abre o app Mensagens com a mensagem já preenchida. Precisa de iPhone e Mac na mesma conta Apple, com o retransmissor de SMS ativado.</p>
                            </div>
                            <span class="text-xs px-2 py-1 rounded-full font-semibold"
                                  style="background: rgba(52,199,89,0.12); color: #1A8F3A;">Sem configuração</span>
                        </div>

                        <!-- Configuração da API -->
                        <div class="px-4 py-3" style="background:var(--surface-0);">
                            <div class="flex items-center gap-3 mb-3">
                                <div class="w-8 h-8 rounded-lg flex items-center justify-center"
                                     style="background:#1769aa;">
                                    <i data-lucide="globe" class="w-4 h-4 text-white"></i>
                                </div>
                                <div>
                                    <p class="text-sm font-medium" style="color:var(--text-primary)">SMS API (Semaphore / Twilio)</p>
                                    <p class="text-xs" style="color:var(--text-tertiary)">Envio direto, sem passos manuais. Precisa de conta no provedor.</p>
                                </div>
                            </div>
                            <form id="sms-api-form" onsubmit="SettingsPage.saveSmsConfig(event)" class="space-y-3">
                                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label class="text-xs font-medium mb-1 block" style="color:var(--text-secondary)">Provedor</label>
                                        <select name="sms_provider" class="input select" onchange="SettingsPage.toggleSmsProviderFields(this.value)">
                                            <option value="semaphore" ${(settings.sms_provider || 'semaphore') === 'semaphore' ? 'selected' : ''}>
                                                Semaphore (Filipinas)
                                            </option>
                                            <option value="twilio" ${settings.sms_provider === 'twilio' ? 'selected' : ''}>
                                                Twilio (Internacional)
                                            </option>
                                        </select>
                                    </div>
                                    <div>
                                        <label class="text-xs font-medium mb-1 block" style="color:var(--text-secondary)">Identificação / Nome do remetente</label>
                                        <input name="sms_sender_id" class="input" placeholder="SUA LOJA" value="${settings.sms_sender_id || ''}">
                                    </div>
                                </div>
                                <div>
                                    <label class="text-xs font-medium mb-1 block" style="color:var(--text-secondary)">Chave de API</label>
                                    <input name="sms_api_key" type="password" class="input font-mono" placeholder="Sua chave de API" value="${settings.sms_api_key || ''}">
                                </div>
                                <div id="twilio-fields" class="${settings.sms_provider === 'twilio' ? '' : 'hidden'} space-y-3">
                                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        <div>
                                            <label class="text-xs font-medium mb-1 block" style="color:var(--text-secondary)">SID da conta (Twilio)</label>
                                            <input name="sms_account_sid" class="input font-mono text-xs" placeholder="ACxxxxxxxx" value="${settings.sms_account_sid || ''}">
                                        </div>
                                        <div>
                                            <label class="text-xs font-medium mb-1 block" style="color:var(--text-secondary)">Número de origem (Twilio)</label>
                                            <input name="sms_from_number" class="input font-mono" placeholder="+55 85 9XXXX-XXXX" value="${settings.sms_from_number || ''}">
                                        </div>
                                    </div>
                                </div>
                                <div class="flex items-center gap-3 pt-1">
                                    <button type="submit" class="btn btn-primary btn-sm">
                                        <i data-lucide="save" class="w-3.5 h-3.5"></i> Salvar API de SMS
                                    </button>
                                    <a href="https://semaphore.co" target="_blank"
                                       class="text-xs text-blue-500 hover:underline">Semaphore →</a>
                                    <a href="https://twilio.com" target="_blank"
                                       class="text-xs text-blue-500 hover:underline">Twilio →</a>
                                </div>
                            </form>
                        </div>
                    </div>

                    <!-- Modelos de mensagem SMS -->
                    <div>
                        <div class="flex items-center justify-between mb-3">
                            <p class="text-sm font-semibold" style="color:var(--text-primary)">
                                <i data-lucide="file-text" class="w-4 h-4 inline-block mr-1 opacity-60"></i>
                                Modelos de mensagem
                            </p>
                            <button onclick="SettingsPage.addSmsTemplate()" class="btn btn-ghost btn-sm">
                                <i data-lucide="plus" class="w-3.5 h-3.5"></i> Adicionar
                            </button>
                        </div>
                        <p class="text-xs mb-3" style="color:var(--text-tertiary)">
                            Variáveis disponíveis:
                            <code class="px-1 rounded" style="background:var(--surface-2)">{name}</code>
                            <code class="px-1 rounded" style="background:var(--surface-2)">{amount}</code>
                            <code class="px-1 rounded" style="background:var(--surface-2)">{date}</code>
                            <code class="px-1 rounded" style="background:var(--surface-2)">{days}</code>
                            <code class="px-1 rounded" style="background:var(--surface-2)">{company}</code>
                            <code class="px-1 rounded" style="background:var(--surface-2)">{phone}</code>
                        </p>
                        <div id="sms-templates-list" class="space-y-3">
                            ${await SettingsPage._renderTemplates()}
                        </div>
                    </div>
                </details>

                <!-- Exportação -->
                <div class="glass-card p-6">
                    <h3 class="text-lg font-bold text-gray-800 dark:text-white mb-2 flex items-center gap-2">
                        <i data-lucide="download" class="w-5 h-5 text-green-500"></i> Exportar dados
                    </h3>
                    <p class="text-sm text-gray-500 dark:text-slate-400 mb-4">Escolha quais dados exportar. Sempre inclui uma aba de resumo com os indicadores.</p>
                    <div class="flex flex-wrap gap-3">
                        <button onclick="SettingsPage.showExportModal()" class="btn btn-success">
                            <i data-lucide="file-spreadsheet" class="w-4 h-4"></i> Escolher e exportar (.xlsx)
                        </button>
                        <button onclick="App.api('open_excel_dir')" class="btn btn-ghost" title="Abrir a pasta de exportações">
                            <i data-lucide="folder-open" class="w-4 h-4"></i> Abrir pasta de exportações
                        </button>
                        <button onclick="App.api('open_pdf_dir')" class="btn btn-ghost" title="Abrir a pasta de PDFs">
                            <i data-lucide="folder-open" class="w-4 h-4"></i> Abrir pasta de PDFs
                        </button>
                    </div>
                </div>

                ${!restrictedDemo ? `
                <!-- Backup -->
                <div class="glass-card p-6">
                    <h3 class="text-lg font-bold text-gray-800 dark:text-white mb-4 flex items-center gap-2">
                        <i data-lucide="hard-drive" class="w-5 h-5 text-amber-500"></i> Backup e sincronização
                    </h3>
                    
                    <div class="flex items-center gap-4 mb-4 p-3 rounded-xl ${backupInfo.online ? 'bg-green-50 dark:bg-green-900/10' : 'bg-amber-50 dark:bg-amber-900/10'}">
                        <div class="w-3 h-3 rounded-full ${backupInfo.online ? 'bg-green-500 animate-pulse' : 'bg-amber-500'}"></div>
                        <span class="text-sm font-medium ${backupInfo.online ? 'text-green-700 dark:text-green-400' : 'text-amber-700 dark:text-amber-400'}">
                            ${backupInfo.online ? 'Online — sincronização na nuvem disponível' : 'Offline — só backup local'}
                        </span>
                    </div>

                    ${backupInfo.last_backup ? `
                        <p class="text-xs text-gray-400 dark:text-slate-500 mb-4">Último backup: ${backupInfo.last_backup}</p>
                    ` : ''}

                    <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <button onclick="SettingsPage.backupLocal()" class="btn btn-primary">
                            <i data-lucide="save" class="w-4 h-4"></i> Backup local
                        </button>
                        <button onclick="SettingsPage.syncDrive()" class="btn ${driveSetup ? 'btn-success' : 'btn-ghost'}">
                            <i data-lucide="cloud-upload" class="w-4 h-4"></i> Sincronizar com o Drive
                        </button>
                        <button onclick="SettingsPage.showRestoreModal()" class="btn btn-ghost" ${backups.length === 0 ? 'disabled title="Nenhum backup disponível"' : ''}>
                            <i data-lucide="rotate-ccw" class="w-4 h-4"></i> Restaurar
                        </button>
                        <button onclick="SettingsPage.openDrive()" class="btn btn-ghost">
                            <i data-lucide="external-link" class="w-4 h-4"></i> ${driveSetup ? 'Abrir o Drive' : 'Configurar o Drive'}
                        </button>
                    </div>

                    <p class="text-xs text-gray-400 dark:text-slate-500 mt-3">
                        O backup local cria 3 cópias: .db (SQLite), .xlsx (Excel) e .json (dados brutos)
                    </p>
                    ${!driveSetup ? `
                        <div class="mt-3 p-3 bg-blue-50 dark:bg-blue-900/10 rounded-xl flex items-start gap-3">
                            <i data-lucide="info" class="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5"></i>
                            <div>
                                <p class="text-xs text-blue-600 dark:text-blue-400">
                                    <strong>Configuração do Google Drive:</strong> coloque o arquivo <code class="bg-blue-100 dark:bg-blue-800/30 px-1 rounded">google_credentials.json</code> na pasta de dados do app para ativar a sincronização na nuvem.
                                </p>
                                <button onclick="App.api('open_data_dir')" class="mt-2 btn btn-ghost btn-sm text-blue-600 dark:text-blue-400">
                                    <i data-lucide="folder-open" class="w-3 h-3"></i> Abrir pasta de dados
                                </button>
                            </div>
                        </div>
                    ` : ''}
                </div>` : ''}

                <!-- Aparência / Temas de cor — estilo Apple -->
                <div class="glass-card p-6">
                    <h3 class="text-base font-semibold flex items-center gap-2 mb-5" style="color:var(--text-primary)">
                        <i data-lucide="paintbrush-2" class="w-4 h-4" style="color:var(--accent)"></i> Aparência
                    </h3>

                    <!-- Linhas de ajustes — lista estilo Apple -->
                    <div class="rounded-xl overflow-hidden" style="border: 0.5px solid var(--surface-2);">

                        <!-- Linha do modo escuro/claro -->
                        <div class="flex items-center justify-between px-4 py-3" style="background:var(--surface-0); border-bottom: 0.5px solid var(--surface-2);">
                            <div class="flex items-center gap-3">
                                <div class="w-8 h-8 rounded-lg flex items-center justify-center" style="background:#52606d;">
                                    <i data-lucide="moon" class="w-4 h-4 text-white"></i>
                                </div>
                                <div>
                                    <p class="text-sm font-medium" style="color:var(--text-primary)">Modo escuro</p>
                                    <p class="text-xs" style="color:var(--text-tertiary)">Alterna a aparência da interface</p>
                                </div>
                            </div>
                            <label class="apple-toggle">
                                <input type="checkbox" ${App.darkMode ? 'checked' : ''} onchange="App.toggleTheme()">
                                <div class="apple-toggle-track"></div>
                            </label>
                        </div>

                        <!-- Linha dos sons da interface -->
                        <div class="flex items-center justify-between px-4 py-3" style="background:var(--surface-0);">
                            <div class="flex items-center gap-3">
                                <div class="w-8 h-8 rounded-lg flex items-center justify-center" style="background:var(--accent);">
                                    <i data-lucide="volume-2" class="w-4 h-4 text-white"></i>
                                </div>
                                <div>
                                    <p class="text-sm font-medium" style="color:var(--text-primary)">Sons e efeitos da interface</p>
                                    <p class="text-xs" style="color:var(--text-tertiary)">Retorno sonoro ao tocar e clicar</p>
                                </div>
                            </div>
                            <div class="flex items-center gap-2">
                                <button onclick="SettingsPage.previewSound()" class="btn btn-ghost btn-sm" title="Ouvir uma prévia">
                                    <i data-lucide="play-circle" class="w-4 h-4" style="color:var(--accent)"></i>
                                </button>
                                <label class="apple-toggle">
                                    <input type="checkbox" id="sounds-toggle"
                                        ${localStorage.getItem('ph-sounds-enabled') !== 'false' ? 'checked' : ''}
                                        onchange="SettingsPage.toggleSounds(this.checked)">
                                    <div class="apple-toggle-track"></div>
                                </label>
                            </div>
                        </div>
                    </div>

                    <!-- Cor de destaque -->
                    <div class="mt-5">
                        <p class="text-xs font-semibold uppercase tracking-wider mb-3" style="color:var(--text-tertiary)">Cor de destaque</p>
                        <div class="flex items-center gap-3 flex-wrap">
                            ${[
                { name: 'blue', color: '#007AFF', appleColor: '#007AFF', label: 'Azul' },
                { name: 'purple', color: '#AF52DE', appleColor: '#AF52DE', label: 'Roxo' },
                { name: 'emerald', color: '#34C759', appleColor: '#34C759', label: 'Verde' },
                { name: 'rose', color: '#FF375F', appleColor: '#FF375F', label: 'Rosa' },
                { name: 'amber', color: '#FF9500', appleColor: '#FF9500', label: 'Laranja' },
            ].map(t => `
                                <button class="theme-swatch ${App.currentTheme === t.name ? 'active' : ''}"
                                        data-theme="${t.name}" title="${t.label}"
                                        style="background:${t.appleColor}; color:${t.appleColor};"
                                        onclick="App.applyColorTheme('${t.name}'); SoundEngine.toggle();">
                                </button>
                            `).join('')}
                        </div>
                        <div class="flex flex-wrap gap-2 mt-3">
                            ${[
                { name: 'blue', label: 'Azul' }, { name: 'purple', label: 'Roxo' },
                { name: 'emerald', label: 'Verde' }, { name: 'rose', label: 'Rosa' }, { name: 'amber', label: 'Laranja' }
            ].map(t => `
                                <button class="btn btn-sm ${App.currentTheme === t.name ? 'btn-primary' : 'btn-ghost'}"
                                        onclick="App.applyColorTheme('${t.name}'); SoundEngine.toggle();">${t.label}</button>
                            `).join('')}
                        </div>
                    </div>
                </div>

                <!-- ═══ WhatsApp e Pix (cobrança copiar-e-colar) ═══ -->
                <div class="glass-card p-6">
                    <h3 class="text-lg font-bold text-gray-800 dark:text-white mb-1 flex items-center gap-2">
                        <i data-lucide="message-circle" class="w-5 h-5 text-green-500"></i> WhatsApp e Pix
                    </h3>
                    <p class="text-xs text-gray-400 dark:text-slate-500 mb-4">
                        Cobrança pronta para copiar e colar na conversa do cliente, com Pix copia-e-cola
                        no valor exato da parcela. Sem conexão com o WhatsApp e sem custo por mensagem.
                    </p>
                    <form id="whatsapp-pix-form" class="space-y-4" onsubmit="SettingsPage.saveWhatsAppPix(event)">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Chave Pix da loja</label>
                                <input name="pix_key" class="input" value="${settings.pix_key || ''}"
                                       placeholder="E-mail, CPF/CNPJ, telefone ou chave aleatória">
                            </div>
                            <div>
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Nome do recebedor Pix</label>
                                <input name="pix_receiver_name" class="input" value="${settings.pix_receiver_name || ''}"
                                       placeholder="Nome que aparece no banco do cliente">
                            </div>
                            <div>
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Cidade do recebedor</label>
                                <input name="pix_city" class="input" value="${settings.pix_city || ''}"
                                       placeholder="ex.: Fortaleza">
                            </div>
                            <div>
                                <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Limite de mensagens por cliente/semana</label>
                                <input name="whatsapp_weekly_limit" type="number" min="0" max="30" class="input"
                                       value="${settings.whatsapp_weekly_limit ?? 3}">
                                <p class="text-xs text-gray-400 dark:text-slate-500 mt-1">0 = sem limite. Evita cobrar o mesmo cliente demais.</p>
                            </div>
                        </div>
                        <div class="flex justify-end">
                            <button type="submit" class="btn btn-primary">
                                <i data-lucide="save" class="w-4 h-4"></i> Salvar WhatsApp e Pix
                            </button>
                        </div>
                    </form>

                    <div class="mt-6 pt-5" style="border-top:0.5px solid var(--surface-2);">
                        <h4 class="font-bold text-gray-800 dark:text-white mb-1">Modelos de mensagem</h4>
                        <p class="text-xs text-gray-400 dark:text-slate-500 mb-4">
                            Variáveis disponíveis: {nome}, {loja}, {valor}, {vencimento},
                            {parcela_atual}/{total_parcelas}, {dias_atraso}, {saldo_restante},
                            {chave_pix} e {pix_copia_e_cola}. Mantenha o tom respeitoso e a
                            identificação da loja.
                        </p>
                        <div class="space-y-4">
                            ${(collectionTemplates || []).map(template => `
                                <div>
                                    <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">
                                        ${template.label}
                                    </label>
                                    <textarea id="wa-template-${template.situation}" class="input w-full" rows="3">${template.text}</textarea>
                                </div>
                            `).join('')}
                        </div>
                        <div class="flex justify-end mt-4">
                            <button onclick="SettingsPage.saveCollectionTemplates()" class="btn btn-primary">
                                <i data-lucide="save" class="w-4 h-4"></i> Salvar modelos
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Informações do app e modo demonstração -->
                <div class="glass-card p-6 border border-gray-100 dark:border-slate-800">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="text-lg font-bold text-gray-800 dark:text-white flex items-center gap-2">
                            <i data-lucide="info" class="w-5 h-5 text-gray-500"></i> Informações do aplicativo
                        </h3>
                        <div class="flex items-center gap-2">
                            ${restrictedDemo ? `
                            <span class="badge badge-pending">Edição de demonstração</span>
                            ` : App.isDemoEdition ? `
                            <span class="badge badge-active">Dados pessoais</span>
                            ` : `
                            <span class="text-sm font-semibold text-gray-600 dark:text-slate-400">Modo demonstração</span>
                            <label class="relative inline-flex items-center cursor-pointer">
                                <input type="checkbox" class="sr-only peer" ${App.isDemoMode ? 'checked' : ''} onchange="SettingsPage.toggleDemo(this.checked)">
                                <div class="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-slate-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-amber-500"></div>
                            </label>
                            `}
                        </div>
                    </div>
                    ${App.isDemoMode ? `
                    <div class="mb-4 p-3 rounded-xl border" style="background:rgba(255,149,0,0.06); border-color:rgba(255,149,0,0.25);">
                        <p class="text-xs font-bold mb-2" style="color:#FF9500;">Modo demonstração ativo — só dados de teste</p>
                        <div class="flex flex-wrap gap-2">
                            <button onclick="SettingsPage.resetDemoData()"
                                class="btn btn-sm flex items-center gap-1.5"
                                style="background:#b7791f; color:white;">
                                <i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i>
                                Recriar dados de demonstração
                            </button>
                            ${restrictedDemo ? `<button onclick="SettingsPage.leaveDemo()"
                                class="btn btn-sm btn-primary">
                                Sair da demonstração
                            </button>` : `<button onclick="SettingsPage.toggleDemo(false)"
                                class="btn btn-sm btn-ghost">
                                Desativar demonstração
                            </button>`}
                        </div>
                    </div>` : ''}
                    <div class="space-y-2 text-sm">
                        <div class="flex justify-between"><span class="text-gray-500 dark:text-slate-400">Versão</span><span class="font-mono">${appInfo.version}</span></div>
                        <div class="flex justify-between items-center">
                            <span class="text-gray-500 dark:text-slate-400">Pasta de dados</span>
                            <button onclick="App.api('open_data_dir')" class="flex items-center gap-1 text-blue-600 dark:text-blue-400 text-xs hover:underline">
                                <i data-lucide="folder-open" class="w-3 h-3"></i> Abrir
                            </button>
                        </div>
                        <div class="flex justify-between"><span class="text-gray-500 dark:text-slate-400">Banco de dados</span><span class="font-mono text-xs truncate max-w-[200px]">${appInfo.db_path}</span></div>
                    </div>
                </div>
            </div>
        `;
        lucide.createIcons();

        // Inicializa o estado da senha e do login ao abrir
        if (!restrictedDemo) {
            Promise.all([
                App.api('is_password_protected'),
                App.api('get_startup_auth_state'),
            ]).then(([enabled, authState]) => {
                const toggle = document.getElementById('password-toggle');
                const startupToggle = document.getElementById('startup-login-toggle');
                const configBtn = document.getElementById('password-config-btn');
                if (toggle) toggle.checked = enabled;
                if (startupToggle) {
                    startupToggle.checked = Boolean(authState?.login_enabled);
                    startupToggle.disabled = !enabled;
                }
                if (configBtn) configBtn.style.display = enabled ? '' : 'none';
            });
        }

        // Liga o salvamento automático
        AutoSave.attach(document.getElementById('company-form'), async () => {
            const form = document.getElementById('company-form');
            await App.api('save_settings', {
                company_name: form.company_name.value,
                company_contact: form.company_contact.value,
                company_address: form.company_address.value,
                currency: form.currency.value,
                language: form.language.value
            });
            App.currencyCode = form.currency.value;
            App.language = form.language.value;
            I18n.setLanguage(App.language);
            const nameEl = document.getElementById('sidebar-company-name');
            if (nameEl) nameEl.textContent = form.company_name.value || App.appName;
        });

        AutoSave.attach(document.getElementById('defaults-form'), async () => {
            const form = document.getElementById('defaults-form');
            await App.api('save_settings', {
                default_interest_rate: form.default_interest_rate.value,
                default_interest_type: form.default_interest_type.value,
                commission_type: form.commission_type.value,
                commission_rate: form.commission_rate.value,
                commission_amount: form.commission_amount.value,
                referral_bonus_enabled: String(form.referral_bonus_enabled?.checked || false),
                referral_bonus_amount: form.referral_bonus_amount?.value || '500',
                referral_bonus_trigger: form.referral_bonus_trigger?.value || 'on_loan_creation',
                auto_penalty_enabled: String(form.auto_penalty_enabled?.checked || false),
                auto_penalty_type: form.auto_penalty_type?.value || 'fixed',
                auto_penalty_rate: form.auto_penalty_rate?.value || '0',
                auto_penalty_grace_days: form.auto_penalty_grace_days?.value || '3',
                auto_penalty_max_pct: form.auto_penalty_max_pct?.value || '0'
            });
        });
    },

    async saveWhatsAppPix(event) {
        event.preventDefault();
        const form = event.target;
        const result = await App.api('save_settings', {
            pix_key: form.pix_key.value,
            pix_receiver_name: form.pix_receiver_name.value,
            pix_city: form.pix_city.value,
            whatsapp_weekly_limit: form.whatsapp_weekly_limit.value,
        });
        if (result && result.success === false) {
            UI.toast(result.error || 'Não foi possível salvar.', 'error');
            return;
        }
        UI.toast('WhatsApp e Pix salvos.', 'success');
    },

    async saveCollectionTemplates() {
        const templates = (this.collectionTemplates || []).map(template => ({
            situation: template.situation,
            text: document.getElementById(`wa-template-${template.situation}`)?.value || '',
            active: template.active,
        }));
        const result = await App.api('save_collection_templates', templates);
        if (!result || result.success === false) {
            UI.toast(result?.error || 'Não foi possível salvar os modelos.', 'error');
            return;
        }
        UI.toast('Modelos de mensagem salvos.', 'success');
    },

    leaveDemo() {
        return App.setDemoMode(false);
    },

    async toggleDemo(enabled) {
        return App.setDemoMode(enabled);
    },

    async resetDemoData() {
        UI.confirm(
            'Recriar os dados de demonstração?\n\nTodos os dados atuais da demonstração serão apagados e trocados por cenários novos, incluindo clientes em atraso (4 níveis de gravidade).',
            async () => {
                // Mostra o aviso de carregamento
                UI.toast('Recriando os dados de demonstração…', 'info');

                // Desativa o botão enquanto carrega
                const btn = document.querySelector('[onclick="SettingsPage.resetDemoData()"]');
                if (btn) {
                    btn.disabled = true;
                    btn.innerHTML = '<i data-lucide="loader-2" class="w-3.5 h-3.5 animate-spin"></i> Em andamento…';
                    lucide.createIcons({ nodes: [btn] });
                }

                const result = await App.api('reset_demo_data');

                if (result.success) {
                    // Atualiza o selo de alertas
                    await App.refreshAlertsBadge();
                    // Vai para os alertas para ver o resultado
                    UI.toast('Dados de demonstração recriados. 10 clientes em atraso criados.', 'success');
                    SoundEngine.success();
                    setTimeout(() => App.navigate('alerts'), 600);
                } else {
                    UI.toast('Erro: ' + (result.error || 'desconhecido'), 'error');
                    if (btn) {
                        btn.disabled = false;
                        btn.innerHTML = '<i data-lucide="refresh-cw" class="w-3.5 h-3.5"></i> Recriar dados de demonstração';
                        lucide.createIcons({ nodes: [btn] });
                    }
                }
            }
        );
    },

    toggleCommissionField(type) {
        document.getElementById('commission-rate-field').classList.toggle('hidden', type === 'fixed_amount');
        document.getElementById('commission-amount-field').classList.toggle('hidden', type !== 'fixed_amount');
    },

    toggleReferralBonus(enabled) {
        const fields = document.getElementById('referral-bonus-fields');
        if (fields) fields.classList.toggle('hidden', !enabled);
        // Salva automaticamente na hora
        const form = document.getElementById('defaults-form');
        if (form) App.api('save_settings', { referral_bonus_enabled: String(enabled) });
    },

    async uploadLogo(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async () => {
            const result = await App.api('save_logo', reader.result);
            if (result.success) {
                UI.toast('Logotipo enviado! Ele vai aparecer na barra lateral.', 'success');
                App.loadLogo();
                // Atualiza a prévia
                const container = document.getElementById('logo-preview-container');
                if (container) container.innerHTML = `<img src="${reader.result}" class="w-full h-full object-cover rounded-2xl">`;
            } else {
                UI.toast('Falha ao enviar o logotipo: ' + result.error, 'error');
            }
        };
        reader.readAsDataURL(file);
    },

    async saveCompany(e) {
        e.preventDefault();
        const form = e.target;
        await App.api('save_settings', {
            company_name: form.company_name.value,
            company_phone: form.company_phone.value.trim(),
            company_contact: form.company_contact.value,
            company_address: form.company_address.value,
            currency: form.currency.value,
            language: form.language.value
        });
        App.currencyCode = form.currency.value;
        App.language = form.language.value;
        I18n.setLanguage(App.language);
        // Atualiza o nome da empresa na barra lateral na hora
        const nameEl = document.getElementById('sidebar-company-name');
        if (nameEl) nameEl.textContent = form.company_name.value || App.appName;
        UI.toast('Dados da empresa salvos!', 'success');
    },

    async saveLoanDefaults(e) {
        e.preventDefault();
        const form = e.target;
        await App.api('save_settings', {
            default_interest_rate: form.default_interest_rate.value,
            default_interest_type: form.default_interest_type.value,
            commission_type: form.commission_type.value,
            commission_rate: form.commission_rate.value,
            commission_amount: form.commission_amount.value,
            auto_penalty_enabled: String(form.auto_penalty_enabled?.checked || false),
            auto_penalty_type: form.auto_penalty_type?.value || 'fixed',
            auto_penalty_rate: form.auto_penalty_rate?.value || '0',
            auto_penalty_grace_days: form.auto_penalty_grace_days?.value || '3',
            auto_penalty_max_pct: form.auto_penalty_max_pct?.value || '0'
        });
        UI.toast('Padrões do contrato salvos!', 'success');
    },

    showCollectorFormById(id) {
        this.showCollectorForm((this.collectors || []).find(c => c.id === id) || null);
    },

    showCollectorForm(collector = null) {
        UI.showModal(collector ? 'Editar cobrador' : 'Adicionar cobrador', `
            <form onsubmit="SettingsPage.saveCollector(event, ${collector?.id || 'null'})" class="space-y-4">
                <div><label class="text-sm font-medium mb-1 block">Nome *</label><input name="name" class="input" required value="${collector?.name || ''}"></div>
                <div><label class="text-sm font-medium mb-1 block">Contato</label><input name="contact" class="input" value="${collector?.contact || ''}"></div>
                <div><label class="text-sm font-medium mb-1 block">Observações</label><textarea name="notes" class="input" rows="2">${collector?.notes || ''}</textarea></div>
                ${collector ? `<label class="flex items-center gap-2 text-sm"><input name="active" type="checkbox" ${collector.active ? 'checked' : ''}> Cobrador ativo</label>` : ''}
                <div class="flex justify-end gap-2"><button type="button" onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button><button class="btn btn-primary">Salvar cobrador</button></div>
            </form>`, { width: 'max-w-md' });
    },

    async saveCollector(event, id) {
        event.preventDefault(); const form = event.target;
        const data = { name: form.name.value, contact: form.contact.value, notes: form.notes.value, active: form.active ? form.active.checked : true };
        const result = id ? await App.api('update_collector', id, data) : await App.api('add_collector', data);
        if (!result?.success) return UI.toast(result?.error || 'Não foi possível salvar o cobrador.', 'error');
        UI.closeModal(); UI.toast('Cobrador salvo.', 'success'); await this.render();
    },

    async exportExcel() {
        UI.toast('Gerando o arquivo Excel…', 'info');
        const result = await App.api('export_excel');
        if (result.success) {
            UI.toast('Excel exportado e aberto! ✓', 'success');
        } else {
            UI.toast('Falha na exportação: ' + result.error, 'error');
        }
    },

    showExportModal() {
        const allSheets = [
            { id: 'clients', label: 'Clientes', icon: 'users', desc: 'Fichas de todos os clientes (nome, contato, renda, indicações)' },
            { id: 'loans', label: 'Contratos', icon: 'banknote', desc: 'Todos os contratos com principal, juros e saldo restante' },
            { id: 'payments', label: 'Pagamentos', icon: 'receipt', desc: 'Todas as movimentações de pagamento' },
            { id: 'amortization', label: 'Carnê / amortização', icon: 'calendar-range', desc: 'Carnê mensal de cada contrato' },
            { id: 'penalties', label: 'Multas', icon: 'alert-circle', desc: 'Todas as multas (pendentes e resolvidas)' },
            { id: 'guarantors', label: 'Fiadores', icon: 'users-round', desc: 'Fiadores, avalistas e assinaturas' },
            { id: 'collateral', label: 'Garantias', icon: 'gem', desc: 'Bens dados em garantia e a situação deles' },
            { id: 'collectors', label: 'Cobradores', icon: 'route', desc: 'Cadastro de cobradores e contratos atribuídos' },
            { id: 'commissions', label: 'Comissões', icon: 'gift', desc: 'Registros das comissões de indicação' },
        ];

        UI.showModal('Exportar para Excel', `
            <div class="space-y-5">
                <!-- Atalhos rápidos -->
                <div>
                    <p class="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Atalhos rápidos</p>
                    <div class="flex flex-wrap gap-2">
                        <button type="button" onclick="SettingsPage._selectAllSheets(true)" class="btn btn-outline btn-sm">✓ Selecionar tudo</button>
                        <button type="button" onclick="SettingsPage._selectAllSheets(false)" class="btn btn-ghost btn-sm">✕ Desmarcar tudo</button>
                        <button type="button" onclick="SettingsPage._presetFinancial()" class="btn btn-ghost btn-sm"><i data-lucide="banknote" class="w-3.5 h-3.5"></i>Só financeiro</button>
                        <button type="button" onclick="SettingsPage._presetClients()" class="btn btn-ghost btn-sm"><i data-lucide="users" class="w-3.5 h-3.5"></i>Só clientes</button>
                    </div>
                </div>

                <!-- Caixas das abas -->
                <div>
                    <p class="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Abas para incluir</p>
                    <div class="space-y-2">
                        ${allSheets.map(s => `
                            <label class="flex items-start gap-3 p-3 rounded-xl border border-gray-100 dark:border-slate-700/50
                                          bg-gray-50/50 dark:bg-slate-800/30 cursor-pointer
                                          hover:bg-blue-50/50 dark:hover:bg-blue-900/10 hover:border-blue-200 dark:hover:border-blue-800/40 transition">
                                <input type="checkbox" class="export-sheet-check mt-0.5 accent-blue-500" value="${s.id}" checked>
                                <div>
                                    <p class="text-sm font-semibold text-gray-800 dark:text-white flex items-center gap-1.5">
                                        <i data-lucide="${s.icon}" class="w-3.5 h-3.5 opacity-60"></i> ${s.label}
                                    </p>
                                    <p class="text-xs text-gray-400 dark:text-slate-500 mt-0.5">${s.desc}</p>
                                </div>
                            </label>
                        `).join('')}
                    </div>
                </div>

                <!-- Filtro de data -->
                <div>
                    <p class="text-xs font-semibold text-gray-500 dark:text-slate-400 uppercase tracking-wider mb-2">Filtro por período <span class="normal-case font-normal text-gray-400">(opcional)</span></p>
                    <div class="grid grid-cols-2 gap-3">
                        <div>
                            <label class="text-xs text-gray-500 dark:text-slate-400 mb-1 block">De</label>
                            <input type="date" id="export-date-from" class="input text-sm">
                        </div>
                        <div>
                            <label class="text-xs text-gray-500 dark:text-slate-400 mb-1 block">Até</label>
                            <input type="date" id="export-date-to" class="input text-sm" value="${new Date().toISOString().split('T')[0]}">
                        </div>
                    </div>
                    <p class="text-xs text-gray-400 dark:text-slate-500 mt-1">Deixe em branco para exportar tudo, sem filtrar por data.</p>
                </div>

                <div class="flex gap-3 justify-end pt-2 border-t border-gray-100 dark:border-slate-700/50">
                    <button type="button" onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button>
                    <button type="button" onclick="SettingsPage.runSelectiveExport()" class="btn btn-success">
                        <i data-lucide="file-spreadsheet" class="w-4 h-4"></i> Gerar Excel
                    </button>
                </div>
            </div>
        `, { width: 'max-w-lg' });
        lucide.createIcons();
    },

    _selectAllSheets(checked) {
        document.querySelectorAll('.export-sheet-check').forEach(cb => cb.checked = checked);
    },
    _presetFinancial() {
        const fin = ['loans', 'payments', 'amortization', 'penalties', 'commissions'];
        document.querySelectorAll('.export-sheet-check').forEach(cb => {
            cb.checked = fin.includes(cb.value);
        });
    },
    _presetClients() {
        document.querySelectorAll('.export-sheet-check').forEach(cb => {
            cb.checked = cb.value === 'clients';
        });
    },

    async runSelectiveExport() {
        const sheets = [...document.querySelectorAll('.export-sheet-check:checked')].map(cb => cb.value);
        if (sheets.length === 0) {
            UI.toast('Selecione pelo menos uma aba para exportar.', 'warning');
            return;
        }
        const dateFrom = document.getElementById('export-date-from').value || null;
        const dateTo = document.getElementById('export-date-to').value || null;
        UI.closeModal();
        UI.toast(`Gerando o Excel (${sheets.length} aba${sheets.length > 1 ? 's' : ''})…`, 'info');
        const result = await App.api('export_excel_selective', sheets, dateFrom, dateTo);
        if (result.success) {
            UI.toast(`Excel exportado e aberto! ✓ (${sheets.length} aba${sheets.length > 1 ? 's' : ''})`, 'success');
        } else {
            UI.toast('Falha na exportação: ' + result.error, 'error');
        }
    },

    setLogoSize(size) {
        localStorage.setItem('ph-logo-size', size);
        const sizes = { S: 'w-20 h-20', M: 'w-28 h-28', L: 'w-36 h-36' };
        const container = document.getElementById('logo-preview-container');
        if (container) {
            // Troca as classes de tamanho
            container.classList.remove('w-20', 'h-20', 'w-28', 'h-28', 'w-36', 'h-36');
            const [w, h] = sizes[size].split(' ');
            container.classList.add(w, h);
        }
        // Atualiza o estado ativo dos botões
        ['S', 'M', 'L'].forEach(s => {
            const btn = document.getElementById(`logo-size-${s}`);
            if (!btn) return;
            if (s === size) {
                btn.className = btn.className.replace(/bg-white.*?hover:border-blue-400/s, 'bg-blue-500 text-white border-blue-500');
            } else {
                btn.className = btn.className.replace('bg-blue-500 text-white border-blue-500',
                    'bg-white dark:bg-slate-800 text-gray-500 border-gray-200 dark:border-slate-600 hover:border-blue-400');
            }
        });
        // Atualiza também o tamanho do logotipo na barra lateral
        App.loadLogo();
    },

    async backupLocal() {
        UI.toast('Criando o backup…', 'info');
        const result = await App.api('do_backup_local');
        if (result.success) {
            UI.toast(`Backup salvo! (${result.files.length} arquivos)`, 'success');
        } else {
            UI.toast('O backup teve erros: ' + result.errors.join(', '), 'warning');
        }
    },

    async showRestoreModal() {
        const backups = await App.api('get_backups_list');
        if (!backups || backups.length === 0) {
            UI.toast('Nenhum backup local disponível.', 'warning');
            return;
        }

        UI.showModal('Restaurar backup', `
            <div class="space-y-4">
                <div class="p-3 rounded-xl" style="background:rgba(255,149,0,0.08); border:1px solid rgba(255,149,0,0.22);">
                    <p class="text-sm font-semibold" style="color:var(--apple-orange)">Isso troca o banco de dados do perfil atual.</p>
                    <p class="text-xs mt-1" style="color:var(--text-secondary)">Um backup de segurança novo é criado automaticamente antes de restaurar. Os arquivos de mídia não são alterados.</p>
                </div>
                <div>
                    <label class="text-xs font-medium mb-1.5 block" style="color:var(--text-secondary)">Backup</label>
                    <select id="restore-backup-select" class="input select">
                        ${backups.map(b => `
                            <option value="${b.name}">${b.timestamp} · ${b.size_mb} MB</option>
                        `).join('')}
                    </select>
                </div>
                <div>
                    <label class="text-xs font-medium mb-1.5 block" style="color:var(--text-secondary)">
                        Digite <code style="background:var(--surface-2); padding:2px 6px; border-radius:4px; font-weight:700; color:var(--apple-orange)">RESTORE</code> para confirmar
                    </label>
                    <input id="restore-confirm-input" class="input font-mono text-center text-lg tracking-widest"
                           placeholder="Digite RESTORE aqui" autocomplete="off" spellcheck="false">
                </div>
                <div class="flex gap-3 justify-end pt-2" style="border-top:0.5px solid var(--surface-2);">
                    <button onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button>
                    <button id="restore-confirm-btn" disabled onclick="SettingsPage._executeRestore()" class="btn"
                            style="background:var(--apple-orange); color:white; opacity:0.5;">
                        <i data-lucide="rotate-ccw" class="w-4 h-4"></i> Restaurar backup
                    </button>
                </div>
            </div>
        `, { width: 'max-w-md' });
        lucide.createIcons();

        const input = document.getElementById('restore-confirm-input');
        const btn = document.getElementById('restore-confirm-btn');
        if (input && btn) {
            input.addEventListener('input', () => {
                btn.disabled = input.value !== 'RESTORE';
                btn.style.opacity = input.value === 'RESTORE' ? '0.9' : '0.5';
            });
            input.focus();
        }
    },

    async _executeRestore() {
        const select = document.getElementById('restore-backup-select');
        const input = document.getElementById('restore-confirm-input');
        if (!select || !input || input.value !== 'RESTORE') {
            UI.toast('Você precisa digitar RESTORE para confirmar.', 'warning');
            return;
        }

        UI.closeModal();
        UI.toast('Restaurando o backup…', 'info');
        const result = await App.api('restore_backup', select.value);
        if (result.success) {
            SoundEngine.success();
            UI.toast('Backup restaurado. Recarregando o painel…', 'success');
            await App.refreshAlertsBadge();
            App.navigate('dashboard');
        } else {
            UI.toast('Falha ao restaurar: ' + (result.error || 'erro desconhecido'), 'error');
        }
    },

    async syncDrive() {
        UI.toast('Sincronizando com o Google Drive…', 'info');
        const result = await App.api('do_sync_drive');
        if (result.success) {
            UI.toast(`Sincronizado com o Drive! (${result.uploaded_files.length} arquivos)`, 'success');
        } else {
            UI.toast('Falha na sincronização com o Drive: ' + result.error, 'error');
        }
    },

    async openDrive() {
        const result = await App.api('open_drive');
        if (result.success) {
            UI.toast('Pasta do Google Drive aberta no navegador', 'success');
        } else if (result.opened_folder) {
            UI.toast('Google Drive não configurado. Pasta de dados aberta — coloque o seu credentials.json nela.', 'info');
        } else {
            UI.toast('Não foi possível abrir a pasta do Drive', 'warning');
        }
    },

    toggleSounds(enabled) {
        SoundEngine.setEnabled(enabled);
        SoundEngine.toggle();
        UI.toast(enabled ? 'Sons da interface ativados.' : 'Sons da interface desativados.', 'info');
    },

    previewSound() {
        const prev = SoundEngine.enabled;
        SoundEngine.enabled = true;
        SoundEngine.success();
        setTimeout(() => SoundEngine.click(), 300);
        setTimeout(() => { SoundEngine.enabled = prev; }, 600);
    },

    // ─── Configuração de SMS ──────────────────────────────────
    toggleSmsProviderFields(provider) {
        const twilioFields = document.getElementById('twilio-fields');
        if (twilioFields) twilioFields.classList.toggle('hidden', provider !== 'twilio');
    },

    async saveSmsConfig(e) {
        e.preventDefault();
        const form = e.target;
        await App.api('save_settings', {
            sms_provider: form.sms_provider.value,
            sms_api_key: form.sms_api_key.value,
            sms_sender_id: form.sms_sender_id.value,
            sms_account_sid: form.sms_account_sid?.value || '',
            sms_from_number: form.sms_from_number?.value || '',
        });
        UI.toast('Configuração da API de SMS salva.', 'success');
        SoundEngine.save();
    },

    // ─── Modelos de SMS ───────────────────────────────────────
    async _renderTemplates() {
        const templates = await App.api('get_sms_templates');
        this._smsTemplates = templates;
        return templates.map((t, i) => `
            <div class="rounded-xl p-3 space-y-2" id="tpl-card-${i}"
                 style="background:var(--surface-2); border: 0.5px solid var(--surface-1);">
                <div class="flex items-center gap-2">
                    <input type="text" class="input flex-1 text-sm font-semibold" value="${t.name}"
                           id="tpl-name-${i}" placeholder="Nome do modelo">
                    <button onclick="SettingsPage.deleteSmsTemplate(${i})"
                        class="btn btn-icon btn-ghost btn-sm" title="Excluir">
                        <i data-lucide="trash-2" class="w-3.5 h-3.5" style="color:var(--apple-red)"></i>
                    </button>
                </div>
                <textarea class="input w-full text-sm font-mono leading-relaxed resize-none" rows="3"
                          id="tpl-text-${i}" placeholder="Texto da mensagem…">${t.text}</textarea>
                <button onclick="SettingsPage.saveSmsTemplate(${i})" class="btn btn-primary btn-sm">
                    <i data-lucide="save" class="w-3.5 h-3.5"></i> Salvar
                </button>
            </div>
        `).join('');
    },

    async saveSmsTemplate(index) {
        const name = document.getElementById(`tpl-name-${index}`)?.value?.trim();
        const text = document.getElementById(`tpl-text-${index}`)?.value?.trim();
        if (!name || !text) { UI.toast('Nome e texto são obrigatórios.', 'warning'); return; }

        const templates = await App.api('get_sms_templates');
        if (templates[index]) {
            templates[index].name = name;
            templates[index].text = text;
        }
        await App.api('save_sms_templates', templates);
        UI.toast('Modelo salvo.', 'success');
        SoundEngine.save();
    },

    async addSmsTemplate() {
        const templates = await App.api('get_sms_templates');
        templates.push({
            id: 'custom_' + Date.now(),
            name: 'Novo modelo',
            text: 'Olá {name}, sua parcela de {amount} está com {days} dias de atraso. Por favor, entre em contato. — {company}'
        });
        await App.api('save_sms_templates', templates);

        // Recarrega a lista de modelos
        const list = document.getElementById('sms-templates-list');
        if (list) {
            list.innerHTML = await this._renderTemplates();
            lucide.createIcons();
        }
        UI.toast('Novo modelo adicionado!', 'success');
    },

    async deleteSmsTemplate(index) {
        const templates = await App.api('get_sms_templates');
        if (templates.length <= 1) {
            UI.toast('Não é possível excluir o último modelo.', 'warning');
            return;
        }
        templates.splice(index, 1);
        await App.api('save_sms_templates', templates);

        const list = document.getElementById('sms-templates-list');
        if (list) {
            list.innerHTML = await this._renderTemplates();
            lucide.createIcons();
        }
        UI.toast('Modelo excluído.', 'info');
    },

    // ═══════════════════════════════════════════════════════════════
    // GESTÃO DE PERFIS
    // ═══════════════════════════════════════════════════════════════

    _profileColors: [
        { value: '#007AFF', label: 'Azul' },
        { value: '#AF52DE', label: 'Roxo' },
        { value: '#34C759', label: 'Verde' },
        { value: '#FF375F', label: 'Rosa' },
        { value: '#FF9500', label: 'Laranja' },
        { value: '#5856D6', label: 'Índigo' },
        { value: '#FF6482', label: 'Coral' },
        { value: '#30B0C7', label: 'Verde-azulado' },
    ],

    showCreateProfileModal() {
        const colorPicker = this._profileColors.map(c => `
            <button type="button" class="profile-color-btn w-7 h-7 rounded-full border-2 border-transparent transition hover:scale-110"
                    style="background:${c.value}" data-color="${c.value}" title="${c.label}"
                    onclick="document.querySelectorAll('.profile-color-btn').forEach(b=>b.style.borderColor='transparent'); this.style.borderColor='white'; document.getElementById('new-profile-color').value='${c.value}'">
            </button>
        `).join('');

        UI.showModal('Criar novo perfil', `
            <div class="space-y-4">
                <div>
                    <label class="text-xs font-medium mb-1 block" style="color:var(--text-secondary)">Nome do perfil *</label>
                    <input id="new-profile-name" class="input" placeholder="ex.: Loja 2, Teste, Sócio..." autofocus>
                </div>
                <div>
                    <label class="text-xs font-medium mb-1 block" style="color:var(--text-secondary)">Descrição</label>
                    <input id="new-profile-desc" class="input" placeholder="Descrição opcional...">
                </div>
                <div>
                    <label class="text-xs font-medium mb-1.5 block" style="color:var(--text-secondary)">Cor</label>
                    <div class="flex items-center gap-2 flex-wrap">${colorPicker}</div>
                    <input type="hidden" id="new-profile-color" value="#007AFF">
                </div>
                <div class="flex gap-3 justify-end pt-2" style="border-top:0.5px solid var(--surface-2);">
                    <button onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button>
                    <button onclick="SettingsPage.createProfile()" class="btn btn-primary">
                        <i data-lucide="plus" class="w-4 h-4"></i> Criar perfil
                    </button>
                </div>
            </div>
        `, { width: 'max-w-md' });
        lucide.createIcons();
        // Seleciona a primeira cor automaticamente
        setTimeout(() => {
            const first = document.querySelector('.profile-color-btn');
            if (first) first.style.borderColor = 'white';
        }, 50);
    },

    async createProfile() {
        const name = document.getElementById('new-profile-name')?.value?.trim();
        const desc = document.getElementById('new-profile-desc')?.value?.trim() || '';
        const color = document.getElementById('new-profile-color')?.value || '#007AFF';

        if (!name) {
            UI.toast('O nome do perfil é obrigatório.', 'warning');
            return;
        }

        UI.closeModal();
        UI.toast('Criando o perfil...', 'info');
        const result = await App.api('create_new_profile', name, desc, color);
        if (result.success) {
            SoundEngine.success();
            UI.toast(`Perfil "${name}" criado! ✓`, 'success');
            App.navigate('settings');
        } else {
            UI.toast('Erro: ' + (result.error || 'desconhecido'), 'error');
        }
    },

    async showEditProfileModal(profileId) {
        const profiles = await App.api('get_profiles');
        const profile = profiles.find(p => p.id === profileId);
        if (!profile) return;

        const colorPicker = this._profileColors.map(c => `
            <button type="button" class="edit-profile-color-btn w-7 h-7 rounded-full border-2 transition hover:scale-110"
                    style="background:${c.value}; border-color:${c.value === profile.color ? 'white' : 'transparent'}"
                    data-color="${c.value}" title="${c.label}"
                    onclick="document.querySelectorAll('.edit-profile-color-btn').forEach(b=>b.style.borderColor='transparent'); this.style.borderColor='white'; document.getElementById('edit-profile-color').value='${c.value}'">
            </button>
        `).join('');

        UI.showModal('Editar perfil', `
            <div class="space-y-4">
                <div>
                    <label class="text-xs font-medium mb-1 block" style="color:var(--text-secondary)">Nome do perfil</label>
                    <input id="edit-profile-name" class="input" value="${profile.name}">
                </div>
                <div>
                    <label class="text-xs font-medium mb-1 block" style="color:var(--text-secondary)">Descrição</label>
                    <input id="edit-profile-desc" class="input" value="${profile.description || ''}">
                </div>
                <div>
                    <label class="text-xs font-medium mb-1.5 block" style="color:var(--text-secondary)">Cor</label>
                    <div class="flex items-center gap-2 flex-wrap">${colorPicker}</div>
                    <input type="hidden" id="edit-profile-color" value="${profile.color || '#007AFF'}">
                </div>
                <div class="flex gap-3 justify-end pt-2" style="border-top:0.5px solid var(--surface-2);">
                    <button onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button>
                    <button onclick="SettingsPage.saveEditProfile('${profileId}')" class="btn btn-primary">
                        <i data-lucide="save" class="w-4 h-4"></i> Salvar
                    </button>
                </div>
            </div>
        `, { width: 'max-w-md' });
        lucide.createIcons();
    },

    async saveEditProfile(profileId) {
        const name = document.getElementById('edit-profile-name')?.value?.trim();
        const desc = document.getElementById('edit-profile-desc')?.value?.trim() || '';
        const color = document.getElementById('edit-profile-color')?.value || '#007AFF';

        if (!name) {
            UI.toast('O nome do perfil é obrigatório.', 'warning');
            return;
        }

        UI.closeModal();
        const result = await App.api('rename_existing_profile', profileId, name, desc, color);
        if (result.success) {
            SoundEngine.save();
            UI.toast('Perfil atualizado ✓', 'success');
            App.navigate('settings');
        } else {
            UI.toast('Erro: ' + (result.error || 'desconhecido'), 'error');
        }
    },

    async switchProfile(profileId) {
        const profiles = await App.api('get_profiles');
        const target = profiles.find(p => p.id === profileId);
        if (!target) return;

        // Verificação de senha
        const allowed = await this._requirePassword('trocar de perfil');
        if (!allowed) return;

        UI.confirm(
            `Trocar para o perfil "${target.name}"?\n\nO aplicativo vai recarregar com os dados deste perfil.`,
            async () => {
                UI.toast('Trocando de perfil...', 'info');
                const result = await App.api('switch_active_profile', profileId);
                if (result.success) {
                    SoundEngine.success();
                    window.location.reload();
                } else {
                    UI.toast('Erro: ' + (result.error || 'desconhecido'), 'error');
                }
            }
        );
    },

    async deleteProfile(profileId, profileName) {
        // Verificação de senha
        const allowed = await this._requirePassword('excluir o perfil');
        if (!allowed) return;

        UI.confirm(
            `Excluir o perfil "${profileName}"?\n\nIsso apaga de vez o banco de dados e todos os dados dele. Não tem como desfazer.`,
            async () => {
                UI.toast('Excluindo o perfil...', 'info');
                const result = await App.api('delete_existing_profile', profileId);
                if (result.success) {
                    SoundEngine.success();
                    UI.toast(`Perfil "${profileName}" excluído.`, 'success');
                    App.navigate('settings');
                } else {
                    UI.toast('Erro: ' + (result.error || 'desconhecido'), 'error');
                }
            }
        );
    },

    async resetProfileData() {
        // Verificação de senha
        const allowed = await this._requirePassword('zerar o perfil');
        if (!allowed) return;

        const profiles = await App.api('get_profiles');
        const active = profiles.find(p => p.is_active);
        const name = active ? active.name : 'Perfil atual';

        // Mostra o modal de confirmação "digite RESET"
        UI.showModal('Zerar dados do perfil', `
            <div class="space-y-4">
                <div class="p-3 rounded-xl" style="background:rgba(255,59,48,0.06); border:1px solid rgba(255,59,48,0.2);">
                    <p class="text-sm font-semibold" style="color:var(--apple-red)">
                        Isso apaga de vez TODOS os dados de "${name}":
                    </p>
                    <ul class="text-xs mt-2 space-y-1" style="color:var(--text-secondary)">
                        <li>• Todos os clientes e os documentos deles</li>
                        <li>• Todos os contratos e carnês de amortização</li>
                        <li>• Todos os pagamentos e multas</li>
                        <li>• Todas as comissões</li>
                    </ul>
                </div>
                <div class="p-3 rounded-xl" style="background:rgba(52,199,89,0.06); border:1px solid rgba(52,199,89,0.2);">
                    <p class="text-xs" style="color:#1A8F3A">
                        Um backup é criado automaticamente antes de zerar.<br>
                        Dados da empresa, configuração de SMS e preferências são mantidos.
                    </p>
                </div>
                <div>
                    <label class="text-xs font-medium mb-1.5 block" style="color:var(--text-secondary)">
                        Digite <code style="background:var(--surface-2); padding:2px 6px; border-radius:4px; font-weight:700; color:var(--apple-red)">RESET</code> para confirmar
                    </label>
                    <input id="reset-confirm-input" class="input font-mono text-center text-lg tracking-widest"
                           placeholder="Digite RESET aqui" autocomplete="off" spellcheck="false"
                           oninput="document.getElementById('reset-confirm-btn').disabled = this.value !== 'RESET'">
                </div>
                <div class="flex gap-3 justify-end pt-2" style="border-top:0.5px solid var(--surface-2);">
                    <button onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button>
                    <button id="reset-confirm-btn" disabled onclick="SettingsPage._executeReset()" class="btn"
                            style="background:var(--apple-red); color:white; opacity:0.5;"
                            onmouseenter="if(!this.disabled) this.style.opacity='1'"
                            onmouseleave="if(!this.disabled) this.style.opacity='0.85'">
                        <i data-lucide="alert-triangle" class="w-4 h-4"></i> Apagar todos os dados
                    </button>
                </div>
            </div>
        `, { width: 'max-w-md' });
        lucide.createIcons();

        // Ativa o botão quando RESET é digitado
        const input = document.getElementById('reset-confirm-input');
        if (input) {
            input.addEventListener('input', () => {
                const btn = document.getElementById('reset-confirm-btn');
                if (btn) {
                    btn.disabled = input.value !== 'RESET';
                    btn.style.opacity = input.value === 'RESET' ? '0.85' : '0.5';
                }
            });
            input.focus();
        }
    },

    async _executeReset() {
        const input = document.getElementById('reset-confirm-input');
        if (!input || input.value !== 'RESET') {
            UI.toast('Você precisa digitar RESET para confirmar.', 'warning');
            return;
        }
        UI.closeModal();
        UI.toast('Criando o backup e zerando...', 'info');
        const result = await App.api('reset_current_profile');
        if (result.success) {
            SoundEngine.success();
            UI.toast('Perfil zerado. Todos os dados foram apagados.', 'success');
            await App.refreshAlertsBadge();
            App.navigate('dashboard');
        } else {
            UI.toast('Erro: ' + (result.error || 'desconhecido'), 'error');
        }
    },

    // ═══════════════════════════════════════════════════════════════
    // PROTEÇÃO POR SENHA
    // ═══════════════════════════════════════════════════════════════

    /**
     * Verifica se a senha é exigida e pede a senha.
     * Retorna true se a ação é permitida, false se cancelada ou senha errada.
     */
    async _requirePassword(actionName) {
        const isProtected = await App.api('is_password_protected');
        if (!isProtected) return true; // Sem senha definida, permite

        return new Promise(resolve => {
            UI.showModal('Senha necessária', `
                <div class="space-y-4">
                    <p class="text-sm" style="color:var(--text-secondary)">
                        Digite sua senha para <strong>${actionName}</strong>.
                    </p>
                    <input id="password-check-input" type="password" class="input text-center text-lg"
                           placeholder="Digite a senha" autocomplete="off"
                           onkeydown="if(event.key==='Enter') document.getElementById('password-check-btn').click()">
                    <p id="password-check-error" class="text-xs text-center hidden" style="color:var(--apple-red)">
                        Senha incorreta. Tente de novo.
                    </p>
                    <div class="flex gap-3 justify-end pt-2" style="border-top:0.5px solid var(--surface-2);">
                        <button onclick="UI.closeModal(); SettingsPage._pwResolve && SettingsPage._pwResolve(false);" class="btn btn-ghost">Cancelar</button>
                        <button id="password-check-btn" onclick="SettingsPage._checkPassword()" class="btn btn-primary">
                            <i data-lucide="unlock" class="w-4 h-4"></i> Desbloquear
                        </button>
                    </div>
                </div>
            `, { width: 'max-w-sm', onClose: () => resolve(false) });
            lucide.createIcons();
            this._pwResolve = resolve;
            setTimeout(() => document.getElementById('password-check-input')?.focus(), 100);
        });
    },

    async _checkPassword() {
        const input = document.getElementById('password-check-input');
        if (!input || !input.value) return;
        const result = await App.api('verify_profile_password', input.value);
        if (result.valid) {
            // Limpa o callback onClose ANTES de fechar o modal
            // para não resolver a promessa com false
            const container = document.getElementById('modal-container');
            if (container) container._onClose = null;
            UI.closeModal();
            if (this._pwResolve) { this._pwResolve(true); this._pwResolve = null; }
        } else {
            const err = document.getElementById('password-check-error');
            if (err) err.classList.remove('hidden');
            input.value = '';
            input.focus();
            SoundEngine.error();
        }
    },

    async togglePassword(enabled) {
        if (enabled) {
            // Mostra o modal de definição da senha
            this.showPasswordSetup();
        } else {
            // Pede a senha atual antes de desativar
            const isProtected = await App.api('is_password_protected');
            if (isProtected) {
                const allowed = await this._requirePassword('desativar a senha');
                if (!allowed) {
                    // Volta a marcar o interruptor
                    const toggle = document.getElementById('password-toggle');
                    if (toggle) toggle.checked = true;
                    return;
                }
            }
            await App.api('remove_profile_password');
            const configBtn = document.getElementById('password-config-btn');
            const startupToggle = document.getElementById('startup-login-toggle');
            if (configBtn) configBtn.style.display = 'none';
            if (startupToggle) {
                startupToggle.checked = false;
                startupToggle.disabled = true;
            }
            App.startupLoginEnabled = false;
            document.getElementById('lock-session-btn')?.classList.add('hidden');
            UI.toast('Proteção por senha desativada.', 'info');
            SoundEngine.toggle();
        }
    },

    async toggleStartupLogin(enabled) {
        const toggle = document.getElementById('startup-login-toggle');
        const passwordEnabled = await App.api('is_password_protected');

        if (enabled && !passwordEnabled) {
            this._enableStartupAfterPassword = true;
            this.showPasswordSetup(true);
            return;
        }

        const allowed = await this._requirePassword(
            enabled ? 'ativar o login ao abrir' : 'desativar o login ao abrir'
        );
        if (!allowed) {
            if (toggle) toggle.checked = !enabled;
            return;
        }

        const result = await App.api('set_startup_login_enabled', enabled);
        if (!result?.success) {
            if (toggle) toggle.checked = !enabled;
            UI.toast(result?.error || 'Não foi possível atualizar o login ao abrir.', 'error');
            return;
        }

        App.startupLoginEnabled = enabled;
        document.getElementById('lock-session-btn')?.classList.toggle('hidden', !enabled);
        SoundEngine.toggle();
        UI.toast(
            enabled ? 'Tela de login ativada para a próxima abertura.' : 'Tela de login desativada.',
            enabled ? 'success' : 'info'
        );
    },

    showPasswordSetup(enableStartupLogin = false) {
        this._enableStartupAfterPassword = Boolean(enableStartupLogin);
        UI.showModal('Definir senha', `
            <div class="space-y-4">
                <p class="text-sm" style="color:var(--text-secondary)">
                    Esta senha protege as ações sensíveis do perfil${enableStartupLogin
                        ? ' e vai desbloquear a tela de abertura do aplicativo.'
                        : '. Você também pode ativar o login ao abrir separadamente.'}
                </p>
                <div>
                    <label class="text-xs font-medium mb-1 block" style="color:var(--text-secondary)">Nova senha</label>
                    <input id="new-pw-input" type="password" class="input" placeholder="Digite a senha" autocomplete="new-password">
                </div>
                <div>
                    <label class="text-xs font-medium mb-1 block" style="color:var(--text-secondary)">Confirmar a senha</label>
                    <input id="new-pw-confirm" type="password" class="input" placeholder="Confirme a senha" autocomplete="new-password"
                           onkeydown="if(event.key==='Enter') SettingsPage._savePassword()">
                </div>
                <div class="flex gap-3 justify-end pt-2" style="border-top:0.5px solid var(--surface-2);">
                    <button onclick="UI.closeModal(); SettingsPage._cancelPasswordSetup();" class="btn btn-ghost">Cancelar</button>
                    <button onclick="SettingsPage._savePassword()" class="btn btn-primary">
                        <i data-lucide="lock" class="w-4 h-4"></i> Definir senha
                    </button>
                </div>
            </div>
        `, { width: 'max-w-sm', onClose: () => this._cancelPasswordSetup() });
        lucide.createIcons();
        setTimeout(() => document.getElementById('new-pw-input')?.focus(), 100);
    },

    _cancelPasswordSetup() {
        // Se estava ativando e o usuário cancelou, desmarca o interruptor
        App.api('is_password_protected').then(enabled => {
            const toggle = document.getElementById('password-toggle');
            const startupToggle = document.getElementById('startup-login-toggle');
            if (toggle) toggle.checked = enabled;
            if (startupToggle && this._enableStartupAfterPassword) startupToggle.checked = false;
            const configBtn = document.getElementById('password-config-btn');
            if (configBtn) configBtn.style.display = enabled ? '' : 'none';
            this._enableStartupAfterPassword = false;
        });
    },

    async _savePassword() {
        const pw = document.getElementById('new-pw-input')?.value;
        const confirm = document.getElementById('new-pw-confirm')?.value;
        if (!pw || pw.length < 8) {
            UI.toast('A senha precisa ter pelo menos 8 caracteres.', 'warning');
            return;
        }
        if (pw !== confirm) {
            UI.toast('As senhas não conferem.', 'warning');
            return;
        }
        const enableStartupLogin = Boolean(this._enableStartupAfterPassword);
        const modalContainer = document.getElementById('modal-container');
        if (modalContainer) modalContainer._onClose = null;
        UI.closeModal();
        this._enableStartupAfterPassword = false;
        const result = await App.api(
            'set_profile_password',
            pw,
            enableStartupLogin ? true : null
        );
        if (result.success) {
            const toggle = document.getElementById('password-toggle');
            const startupToggle = document.getElementById('startup-login-toggle');
            if (toggle) toggle.checked = true;
            if (startupToggle) {
                startupToggle.disabled = false;
                if (enableStartupLogin) startupToggle.checked = true;
            }
            const configBtn = document.getElementById('password-config-btn');
            if (configBtn) configBtn.style.display = '';
            if (enableStartupLogin) {
                App.startupLoginEnabled = true;
                document.getElementById('lock-session-btn')?.classList.remove('hidden');
            }
            SoundEngine.success();
            UI.toast(
                enableStartupLogin
                    ? 'Senha e login ao abrir ativados.'
                    : 'Proteção por senha ativada.',
                'success'
            );
        } else {
            UI.toast('Erro: ' + (result.error || 'desconhecido'), 'error');
        }
    },
};
