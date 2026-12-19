/**
 * Prazo Certo — Página de clientes
 */
const ClientsPage = {
    currentPage: 1,
    searchQuery: '',

    async render() {
        const content = document.getElementById('page-content');
        content.innerHTML = `
            <div class="flex items-center justify-between mb-5">
                <div class="flex items-center gap-3 flex-1 max-w-md">
                    <div class="relative flex-1">
                        <i data-lucide="search" class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"></i>
                        <input type="text" id="client-search" class="input pl-10" placeholder="Buscar clientes..." 
                               value="${this.searchQuery}" oninput="ClientsPage.onSearch(this.value)">
                    </div>
                </div>
                <button onclick="ClientsPage.showCreateForm()" class="btn btn-primary">
                    <i data-lucide="user-plus" class="w-4 h-4"></i> Novo cliente
                </button>
            </div>
            <div id="clients-table-container">
                ${UI.skeleton(5)}
            </div>
        `;
        lucide.createIcons();
        await this.loadClients();
    },

    async loadClients() {
        const data = await App.api('get_clients', this.searchQuery, 'created_at', 'DESC', this.currentPage, 15);
        const container = document.getElementById('clients-table-container');

        if (data.clients.length === 0) {
            container.innerHTML = UI.emptyState('users', 'Nenhum cliente ainda',
                'Cadastre o primeiro cliente para começar.',
                '<button onclick="ClientsPage.showCreateForm()" class="btn btn-primary"><i data-lucide="user-plus" class="w-4 h-4"></i> Cadastrar primeiro cliente</button>'
            );
            lucide.createIcons();
            return;
        }

        container.innerHTML = `
            <div class="glass-card overflow-hidden">
                <table class="data-table clients-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Nome</th>
                            <th>Contato</th>
                            <th>Avaliação</th>
                            <th>Cadastro</th>
                            <th class="text-right">Ações</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.clients.map(c => `
                            <tr onclick="App.navigate('client_detail', {id: '${c.id}'})">
                                <td>
                                    <span class="text-xs font-mono font-medium text-blue-600 dark:text-blue-400">${c.id}</span>
                                </td>
                                <td>
                                    <div class="flex items-center gap-3">
                                        <div class="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                                            ${c.first_name[0]}${c.last_name[0]}
                                        </div>
                                        <div>
                                            <p class="font-semibold text-sm">${c.first_name} ${c.last_name}</p>
                                            ${c.address ? `<p class="text-xs text-gray-400 dark:text-slate-500 truncate max-w-[200px]">${c.address}</p>` : ''}
                                        </div>
                                    </div>
                                </td>
                                <td><span class="text-sm">${c.contact || '—'}</span></td>
                                <td>${UI.starRating(c.rating)}</td>
                                <td><span class="text-sm text-gray-400 dark:text-slate-500">${UI.formatDate(c.created_at)}</span></td>
                                <td class="text-right">
                                    <button onclick="event.stopPropagation(); ClientsPage.showEditForm('${c.id}')" class="btn btn-sm btn-ghost" title="Editar">
                                        <i data-lucide="edit-2" class="w-4 h-4"></i>
                                    </button>
                                    <button onclick="event.stopPropagation(); ClientsPage.deleteClient('${c.id}')" class="btn btn-sm btn-ghost text-red-500" title="Excluir">
                                        <i data-lucide="trash-2" class="w-4 h-4"></i>
                                    </button>
                                </td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
            ${UI.pagination(data.page, data.total_pages, 'ClientsPage.goToPage')}
        `;
        lucide.createIcons();
    },

    onSearch(val) {
        this.searchQuery = val;
        this.currentPage = 1;
        clearTimeout(this._searchTimer);
        this._searchTimer = setTimeout(() => this.loadClients(), 300);
    },

    goToPage(page) {
        this.currentPage = page;
        this.loadClients();
    },

    async showCreateForm() {
        const allClients = await App.api('get_all_clients_simple');
        const referralOptions = allClients.map(c =>
            `<option value="${c.id}">${c.first_name} ${c.last_name} (${c.id})</option>`
        ).join('');

        UI.showModal('Novo cliente', `
            <form onsubmit="ClientsPage.submitCreate(event)" class="space-y-4">
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Nome *</label>
                        <input name="first_name" class="input" required placeholder="Maria">
                    </div>
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Sobrenome *</label>
                        <input name="last_name" class="input" required placeholder="Silva">
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">CPF</label>
                        <input name="cpf" class="input" placeholder="000.000.000-00" inputmode="numeric">
                    </div>
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">RG / documento</label>
                        <input name="id_number" class="input" placeholder="RG, CNH ou outro documento">
                    </div>
                </div>
                <div>
                    <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Data de nascimento</label>
                    <input name="date_of_birth" type="date" class="input" max="${new Date().toISOString().split('T')[0]}">
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Empregador</label>
                        <input name="employer" class="input" placeholder="Nome da empresa">
                    </div>
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Ocupação</label>
                        <input name="occupation" class="input" placeholder="Cargo">
                    </div>
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Gênero</label>
                        <select name="gender" class="input select">
                            <option value="">— Não informado —</option>
                            <option value="female">Feminino</option>
                            <option value="male">Masculino</option>
                            <option value="non_binary">Não binário</option>
                            <option value="prefer_not_to_say">Prefiro não dizer</option>
                        </select>
                    </div>
                </div>
                <div>
                    <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Endereço</label>
                    <div class="flex gap-2">
                        <div class="relative flex-1">
                            <input name="address" id="create-address-input" class="input w-full" placeholder="Digite para buscar o endereço…"
                                   oninput="if(ClientsPage._addrCoords) delete ClientsPage._addrCoords['create-address-input']; ClientsPage.searchAddress(this.value, 'create-addr-results', 'create-address-input')" autocomplete="off">
                            <div id="create-addr-results" class="absolute z-50 w-full mt-1 rounded-xl overflow-hidden shadow-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 hidden max-h-48 overflow-y-auto"></div>
                        </div>
                        <button type="button" title="Ver no mapa" class="btn btn-ghost btn-icon flex-shrink-0 text-blue-500"
                                onclick="ClientsPage.openMapFromInput('create-address-input')">
                            <i data-lucide="map-pin" class="w-4 h-4"></i>
                        </button>
                    </div>
                    <div class="mt-1.5">
                        <input name="address_detail" class="input text-sm" placeholder="Complemento, ponto de referência…">
                        <p class="text-xs text-gray-400 dark:text-slate-500 mt-0.5">Opcional: apartamento, ponto de referência, bairro etc.</p>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Telefone</label>
                        <input name="contact" type="tel" class="input" placeholder="(11) 98765-4321">
                    </div>
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Avaliação</label>
                        <select name="rating" class="input select">
                            <option value="1">⭐ 1 estrela</option>
                            <option value="2">⭐⭐ 2 estrelas</option>
                            <option value="3">⭐⭐⭐ 3 estrelas</option>
                            <option value="4">⭐⭐⭐⭐ 4 estrelas</option>
                            <option value="5" selected>⭐⭐⭐⭐⭐ 5 estrelas</option>
                        </select>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">E-mail</label>
                        <input name="email" type="email" class="input" placeholder="E-mail do cliente">
                    </div>
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Renda mensal (${UI.currencyCode()})</label>
                        <input name="monthly_income" type="number" class="input" min="0" step="0.01" inputmode="decimal" placeholder="0">
                    </div>
                </div>
                <div>
                    <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Indicado por</label>
                    <select name="referred_by" class="input select">
                        <option value="">— Nenhum —</option>
                        ${referralOptions}
                    </select>
                </div>
                <div>
                    <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Observações</label>
                    <textarea name="notes" class="input" rows="2" placeholder="Observações..."></textarea>
                </div>
                <div class="flex gap-3 justify-end pt-2">
                    <button type="button" onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button>
                    <button type="submit" class="btn btn-primary"><i data-lucide="check" class="w-4 h-4"></i> Cadastrar cliente</button>
                </div>
            </form>
        `, { width: 'max-w-xl' });
        // Ativa o clique fora para fechar a lista de endereços
        setTimeout(function () { ClientsPage._setupOutsideClick(); }, 100);
    },

    async submitCreate(e) {
        e.preventDefault();
        const form = e.target;
        const data = {
            first_name: form.first_name.value,
            last_name: form.last_name.value,
            address: form.address.value,
            address_detail: form.address_detail?.value || '',
            contact: form.contact.value.trim(),
            email: form.email.value || '',
            monthly_income: parseFloat(form.monthly_income.value) || 0,
            id_number: form.id_number?.value || '',
            cpf: form.cpf?.value || '',
            date_of_birth: form.date_of_birth?.value || '',
            employer: form.employer?.value || '',
            occupation: form.occupation?.value || '',
            gender: form.gender?.value || '',
            rating: parseInt(form.rating.value),
            referred_by: form.referred_by.value || null,
            notes: form.notes.value
        };
        const id = await App.api('create_client', data);
        if (!id || id.success === false) {
            UI.toast(id?.error || 'Não foi possível cadastrar o cliente.', 'error');
            return;
        }
        UI.closeModal();
        UI.toast(`Cliente ${id} cadastrado com sucesso!`, 'success');
        if (App.currentPage === 'clients') await this.loadClients();
        else App.navigate('clients');
    },

    async showEditForm(clientId) {
        const client = await App.api('get_client', clientId);
        const allClients = await App.api('get_all_clients_simple');
        const referralOptions = allClients.filter(c => c.id !== clientId).map(c =>
            `<option value="${c.id}" ${client.referred_by === c.id ? 'selected' : ''}>${c.first_name} ${c.last_name} (${c.id})</option>`
        ).join('');

        UI.showModal('Editar cliente', `
            <form onsubmit="ClientsPage.submitEdit(event, '${clientId}')" class="space-y-4">
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Nome *</label>
                        <input name="first_name" class="input" required value="${client.first_name}">
                    </div>
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Sobrenome *</label>
                        <input name="last_name" class="input" required value="${client.last_name}">
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">CPF</label>
                        <input name="cpf" class="input" value="${client.cpf || ''}" placeholder="000.000.000-00" inputmode="numeric">
                    </div>
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">RG / documento</label>
                        <input name="id_number" class="input" value="${client.id_number || ''}" placeholder="RG, CNH ou outro documento">
                    </div>
                </div>
                <div>
                    <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Data de nascimento</label>
                    <input name="date_of_birth" type="date" class="input" value="${client.date_of_birth || ''}" max="${new Date().toISOString().split('T')[0]}">
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Empregador</label>
                        <input name="employer" class="input" value="${client.employer || ''}" placeholder="Nome da empresa">
                    </div>
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Ocupação</label>
                        <input name="occupation" class="input" value="${client.occupation || ''}" placeholder="Cargo">
                    </div>
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Gênero</label>
                        <select name="gender" class="input select">
                            ${[['','— Não informado —'],['female','Feminino'],['male','Masculino'],['non_binary','Não binário'],['prefer_not_to_say','Prefiro não dizer']].map(([value,label]) => `<option value="${value}" ${client.gender === value ? 'selected' : ''}>${label}</option>`).join('')}
                        </select>
                    </div>
                </div>
                <div>
                    <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Endereço</label>
                    <div class="flex gap-2">
                        <div class="relative flex-1">
                            <input name="address" id="edit-address-input" class="input w-full" placeholder="Digite para buscar o endereço…"
                                   value="${client.address || ''}"
                                   oninput="if(ClientsPage._addrCoords) delete ClientsPage._addrCoords['edit-address-input']; ClientsPage.searchAddress(this.value, 'edit-addr-results', 'edit-address-input')" autocomplete="off">
                            <div id="edit-addr-results" class="absolute z-50 w-full mt-1 rounded-xl overflow-hidden shadow-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-800 hidden max-h-48 overflow-y-auto"></div>
                        </div>
                        <button type="button" title="Ver no mapa" class="btn btn-ghost btn-icon flex-shrink-0 text-blue-500"
                                onclick="ClientsPage.openMapFromInput('edit-address-input')">
                            <i data-lucide="map-pin" class="w-4 h-4"></i>
                        </button>
                    </div>
                    <div class="mt-1.5">
                        <input name="address_detail" class="input text-sm" placeholder="Complemento, ponto de referência…" value="${client.address_detail || ''}">
                        <p class="text-xs text-gray-400 dark:text-slate-500 mt-0.5">Opcional: apartamento, ponto de referência, bairro etc.</p>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Telefone</label>
                        <input name="contact" type="tel" class="input" placeholder="(11) 98765-4321" value="${client.contact || ''}">
                    </div>
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Avaliação</label>
                        <select name="rating" class="input select">
                            ${[1, 2, 3, 4, 5].map(i => `<option value="${i}" ${client.rating === i ? 'selected' : ''}>${'⭐'.repeat(i)} ${i} estrela${i > 1 ? 's' : ''}</option>`).join('')}
                        </select>
                    </div>
                </div>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">E-mail</label>
                        <input name="email" type="email" class="input" placeholder="E-mail do cliente" value="${client.email || ''}">
                    </div>
                    <div>
                        <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Renda mensal (${UI.currencyCode()})</label>
                        <input name="monthly_income" type="number" class="input" min="0" step="0.01" inputmode="decimal" value="${client.monthly_income || ''}" placeholder="0">
                    </div>
                </div>
                <div>
                    <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Indicado por</label>
                    <select name="referred_by" class="input select">
                        <option value="">— Nenhum —</option>
                        ${referralOptions}
                    </select>
                </div>
                <div>
                    <label class="text-sm font-medium text-gray-600 dark:text-slate-400 mb-1 block">Observações</label>
                    <textarea name="notes" class="input" rows="2">${client.notes || ''}</textarea>
                </div>
                <div class="flex gap-3 justify-end pt-2">
                    <button type="button" onclick="UI.closeModal()" class="btn btn-ghost">Cancelar</button>
                    <button type="submit" class="btn btn-primary"><i data-lucide="save" class="w-4 h-4"></i> Salvar alterações</button>
                </div>
            </form>
        `, { width: 'max-w-xl' });
        // Ativa o clique fora para fechar a lista de endereços
        setTimeout(function () { ClientsPage._setupOutsideClick(); }, 100);
    },

    async submitEdit(e, clientId) {
        e.preventDefault();
        const form = e.target;
        const data = {
            first_name: form.first_name.value,
            last_name: form.last_name.value,
            address: form.address.value,
            address_detail: form.address_detail?.value || '',
            contact: form.contact.value.trim(),
            email: form.email.value || '',
            monthly_income: parseFloat(form.monthly_income.value) || 0,
            id_number: form.id_number?.value || '',
            cpf: form.cpf?.value || '',
            date_of_birth: form.date_of_birth?.value || '',
            employer: form.employer?.value || '',
            occupation: form.occupation?.value || '',
            gender: form.gender?.value || '',
            rating: parseInt(form.rating.value),
            referred_by: form.referred_by.value || null,
            notes: form.notes.value
        };
        const result = await App.api('update_client', clientId, data);
        if (result?.success === false) {
            UI.toast(result.error || 'Não foi possível atualizar o cliente.', 'error');
            return;
        }
        UI.closeModal();
        UI.toast('Cliente atualizado com sucesso!', 'success');
        this.loadClients();
    },

    deleteClient(clientId) {
        UI.confirm(`Tem certeza de que deseja excluir o cliente ${clientId}? Isso também excluirá todos os empréstimos e pagamentos dele.`,
            async () => {
                await App.api('delete_client', clientId);
                UI.toast('Cliente excluído', 'success');
                ClientsPage.loadClients();
            }
        );
    },

    // ─── Autocompletar endereço (OpenStreetMap Nominatim — grátis, sem chave de API) ─
    _addrTimer: null,
    _addrCoords: {},  // { inputId -> { lat, lon } }
    _outsideClickBound: null,  // referência ao ouvinte de clique fora

    // Fecha todas as listas de endereço abertas
    _closeAllAddrDropdowns() {
        ['create-addr-results', 'edit-addr-results', 'cdetail-addr-results'].forEach(function (id) {
            const el = document.getElementById(id);
            if (el) el.classList.add('hidden');
        });
    },

    // Instala (ou reinstala) o ouvinte de clique fora
    _setupOutsideClick() {
        // Remove o ouvinte antigo, se existir
        if (ClientsPage._outsideClickBound) {
            document.removeEventListener('click', ClientsPage._outsideClickBound, true);
        }
        ClientsPage._outsideClickBound = function (e) {
            const addrContainers = [
                document.getElementById('create-addr-results'),
                document.getElementById('edit-addr-results'),
                document.getElementById('cdetail-addr-results'),
                document.getElementById('create-address-input'),
                document.getElementById('edit-address-input'),
                document.getElementById('cdetail-address-input')
            ].filter(Boolean);
            const clickedInsideAddr = addrContainers.some(function (el) { return el.contains(e.target); });
            if (!clickedInsideAddr) {
                ClientsPage._closeAllAddrDropdowns();
            }
        };
        document.addEventListener('click', ClientsPage._outsideClickBound, true);
    },

    searchAddress(query, resultsId, inputId) {
        clearTimeout(this._addrTimer);
        const results = document.getElementById(resultsId);
        if (!results) return;

        if (!query || query.length < 3) {
            results.classList.add('hidden');
            return;
        }

        this._addrTimer = setTimeout(async () => {
            results.innerHTML = '<div class="px-4 py-3 text-xs text-gray-400 dark:text-slate-500 flex items-center gap-2"><div class="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin"></div> Buscando endereço…</div>';
            results.classList.remove('hidden');
            try {
                const url = `https://nominatim.openstreetmap.org/search?` +
                    `q=${encodeURIComponent(query)}&format=json&addressdetails=1&limit=7`;
                const resp = await fetch(url, {
                    headers: { 'Accept-Language': 'pt-BR', 'User-Agent': 'Prazo-Certo/1.0' }
                });
                const places = await resp.json();

                if (!places.length) {
                    results.innerHTML = '<div class="px-4 py-3 text-xs text-gray-400 dark:text-slate-500">Nenhum endereço encontrado. Tente informar mais detalhes.</div>';
                    return;
                }

                results.innerHTML = '';
                places.forEach(p => {
                    const a = p.address || {};
                    const parts = [
                        a.house_number && a.road ? `${a.house_number} ${a.road}` : (a.road || ''),
                        a.suburb || a.neighbourhood || a.village || a.hamlet || '',
                        a.city || a.town || a.municipality || a.county || '',
                        a.state || ''
                    ].filter(Boolean);
                    const label = parts.length ? parts.join(', ') : p.display_name.split(',').slice(0, 3).join(',');

                    const item = document.createElement('div');
                    item.className = 'px-4 py-2.5 cursor-pointer hover:bg-blue-50 dark:hover:bg-slate-700 transition border-b border-gray-100 dark:border-slate-700/50 last:border-0';
                    item.setAttribute('data-label', label);
                    item.setAttribute('data-lat', p.lat);
                    item.setAttribute('data-lon', p.lon);
                    item.setAttribute('data-input', inputId);
                    item.setAttribute('data-results', resultsId);
                    item.innerHTML = `
                        <p class="font-medium text-sm text-gray-800 dark:text-white">${label}</p>
                        <p class="text-xs text-gray-400 dark:text-slate-500 truncate">${p.display_name}</p>
                    `;
                    item.addEventListener('click', (e) => {
                        const el = e.currentTarget;
                        ClientsPage._pickAddress(
                            el.getAttribute('data-input'),
                            el.getAttribute('data-results'),
                            el.getAttribute('data-label'),
                            el.getAttribute('data-lat'),
                            el.getAttribute('data-lon')
                        );
                    });
                    results.appendChild(item);
                });

            } catch (err) {
                results.innerHTML = '<div class="px-4 py-3 text-xs text-red-400">Não foi possível acessar o OpenStreetMap. Verifique sua conexão com a internet.</div>';
            }
        }, 450);
    },

    _pickAddress(inputId, resultsId, label, lat, lon) {
        // IMPORTANTE: cancela o temporizador para a lista não reaparecer
        clearTimeout(ClientsPage._addrTimer);
        const input = document.getElementById(inputId);
        const results = document.getElementById(resultsId);
        if (input) input.value = label;
        if (results) results.classList.add('hidden');
        // Guarda as coordenadas para o botão do mapa
        if (!ClientsPage._addrCoords) ClientsPage._addrCoords = {};
        ClientsPage._addrCoords[inputId] = { lat: parseFloat(lat), lon: parseFloat(lon), label };
        if (typeof SoundEngine !== 'undefined') SoundEngine.click();
    },

    // Apelido antigo mantido para client_detail.js, que ainda chama selectAddress
    selectAddress(resultsId, label) {
        const inputId = resultsId === 'create-addr-results' ? 'create-address-input'
            : resultsId === 'edit-addr-results' ? 'edit-address-input'
                : 'cdetail-address-input';
        ClientsPage._pickAddress(inputId, resultsId, label, null, null);
    },

    openMapFromInput(inputId) {
        const input = document.getElementById(inputId);
        const address = input ? input.value.trim() : '';
        if (!address) { UI.toast('Informe ou selecione um endereço primeiro.', 'warning'); return; }

        // Fecha a lista antes de abrir o mapa
        clearTimeout(ClientsPage._addrTimer);
        ClientsPage._closeAllAddrDropdowns();

        const coords = ClientsPage._addrCoords && ClientsPage._addrCoords[inputId];
        if (coords && coords.lat) {
            // Já há coordenadas guardadas (escolha na lista ou arrasto anterior)
            UI.showMapModal(address, coords.lat, coords.lon, inputId);
        } else {
            // Sem coordenadas: geocodifica o texto digitado
            UI.toast('Localizando endereço…', 'info');
            fetch('https://nominatim.openstreetmap.org/search?q=' + encodeURIComponent(address) + '&format=json&limit=1',
                { headers: { 'Accept-Language': 'pt-BR', 'User-Agent': 'Prazo-Certo/1.0' } })
                .then(function (r) { return r.json(); })
                .then(function (results) {
                    if (results.length) {
                        const lat = parseFloat(results[0].lat);
                        const lon = parseFloat(results[0].lon);
                        // Guarda as coordenadas geocodificadas
                        if (!ClientsPage._addrCoords) ClientsPage._addrCoords = {};
                        ClientsPage._addrCoords[inputId] = { lat: lat, lon: lon, label: address };
                        UI.showMapModal(address, lat, lon, inputId);
                    } else {
                        UI.showMapModal(address, null, null, inputId);
                    }
                })
                .catch(function () { UI.showMapModal(address, null, null, inputId); });
        }
    },

    // Chamado da ficha do cliente (sem campo — só o texto do endereço)
    openMapForAddress(address) {
        if (!address) return;
        UI.toast('Localizando no mapa…', 'info');
        fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(address)}&format=json&limit=1`,
            { headers: { 'Accept-Language': 'pt-BR', 'User-Agent': 'Prazo-Certo/1.0' } })
            .then(r => r.json())
            .then(results => {
                if (results.length) {
                    UI.showMapModal(address, parseFloat(results[0].lat), parseFloat(results[0].lon));
                } else {
                    UI.showMapModal(address, null, null);
                }
            })
            .catch(() => UI.showMapModal(address, null, null));
    }
};
