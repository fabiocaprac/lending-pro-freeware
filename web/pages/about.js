/**
 * Prazo Certo — Sobre
 * Informações do produto e contato para pedidos de personalização.
 */
const AboutPage = {
    async render() {
        const content = document.getElementById('page-content');

        let version = '1.5.1';
        let appName = 'Prazo Certo';
        try {
            const info = await App.api('get_app_info');
            if (info) {
                version = info.version || version;
                appName = info.name || appName;
            }
        } catch (e) { }

        const supportUrl = 'https://github.com/aston76/lending-pro-freeware/issues';

        content.innerHTML = `
            <!-- Hero -->
            <div class="glass-card p-6 sm:p-8 mb-6 stagger">
                <div class="flex flex-col sm:flex-row items-center sm:items-start gap-5">
                    <div class="w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 overflow-hidden"
                         style="background:#071b3a; box-shadow: 0 6px 18px rgba(0,0,0,0.18);">
                        <img src="assets/lending-pro-mark.png" class="w-full h-full object-cover" alt="Logotipo do Prazo Certo">
                    </div>
                    <div class="text-center sm:text-left min-w-0">
                        <h2 class="text-xl font-bold" style="color: var(--text-primary);">${appName}</h2>
                        <p class="text-sm mt-1" style="color: var(--text-secondary);">
                            Gestão de clientes, contratos, parcelas e cobrança para lojas de crediário.
                        </p>
                        <div class="flex flex-wrap items-center gap-2 mt-3 justify-center sm:justify-start">
                            <span class="badge badge-active">Versão ${version}</span>
                            <span class="badge badge-pending">Crediário organizado</span>
                            <span class="badge" style="background:rgba(52,199,89,0.12); color:#1A8F3A;">Cobrança no WhatsApp</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Sob medida / Personalização -->
            <div class="glass-card p-6 sm:p-8 mb-6 stagger"
                 style="border: 1px solid rgba(0,122,255,0.18); background: linear-gradient(135deg, rgba(0,122,255,0.05), rgba(88,86,214,0.05));">
                <div class="flex items-center gap-3 mb-4">
                    <div class="p-2.5 rounded-xl" style="background: rgba(0,122,255,0.12);">
                        <i data-lucide="wrench" class="w-5 h-5" style="color: var(--accent);"></i>
                    </div>
                    <div>
                        <h3 class="font-bold text-base" style="color: var(--text-primary);">Sob medida para o seu negócio</h3>
                        <p class="text-xs" style="color: var(--text-tertiary);">Personalização profissional</p>
                    </div>
                </div>
                <p class="text-sm mb-5" style="color: var(--text-secondary);">
                    Cada operação de crediário tem suas regras. Se precisar de um campo,
                    outro cálculo de juros, um documento próprio ou um fluxo
                    adaptado ao seu jeito de trabalhar, o sistema pode ser personalizado.
                </p>

                <!-- Cartão de contato -->
                <div class="rounded-2xl p-5" style="background: var(--surface-1); border: 1px solid rgba(0,0,0,0.08);">
                    <div class="flex flex-col sm:flex-row items-center gap-4">
                        <div class="w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0"
                             style="background: rgba(0,122,255,0.12);">
                            <i data-lucide="messages-square" class="w-6 h-6" style="color: var(--accent);"></i>
                        </div>
                        <div class="flex-1 min-w-0 text-center sm:text-left">
                            <p class="text-xs font-semibold uppercase tracking-wider mb-0.5" style="color: var(--text-tertiary);">Suporte público</p>
                            <p class="font-semibold text-sm" style="color: var(--text-primary);">GitHub Issues</p>
                            <p class="text-xs mt-1" style="color: var(--text-secondary);">
                                Relate um problema sem enviar dados de clientes.
                            </p>
                        </div>
                        <button onclick="AboutPage.openSupport('${supportUrl}')"
                                class="btn btn-primary flex items-center gap-2 flex-shrink-0">
                            <i data-lucide="external-link" class="w-4 h-4"></i>
                            <span>Abrir suporte</span>
                        </button>
                    </div>
                </div>
            </div>

            <!-- Detalhes do aplicativo -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 stagger">
                ${AboutPage._featureCard('shield-check', 'Privacidade total',
                    'Os dados da sua loja ficam na sua instância isolada, com backup e exportação completa.',
                    'rgba(52,199,89,0.12)', '#1A8F3A')}
                ${AboutPage._featureCard('calculator', 'Contas certinhas',
                    'Cálculo em centavos, carnê conferido e várias moedas.',
                    'rgba(255,149,0,0.12)', '#B86700')}
                ${AboutPage._featureCard('file-text', "Documentos profissionais",
                    "Contratos, recibos e carnês gerados em um clique.",
                    'rgba(88,86,214,0.12)', '#5856D6')}
            </div>

            <!-- Footer -->
            <div class="mt-6 text-center">
                <p class="text-xs" style="color: var(--text-tertiary);">
                    ${appName} · Versão ${version}
                </p>
            </div>
        `;
        lucide.createIcons();
    },

    _featureCard(icon, title, text, bg, color) {
        return `
            <div class="glass-card p-5">
                <div class="w-10 h-10 rounded-xl flex items-center justify-center mb-3" style="background: ${bg};">
                    <i data-lucide="${icon}" class="w-5 h-5" style="color: ${color};"></i>
                </div>
                <h4 class="font-semibold text-sm mb-1.5" style="color: var(--text-primary);">${title}</h4>
                <p class="text-xs leading-relaxed" style="color: var(--text-secondary);">${text}</p>
            </div>
        `;
    },

    async openSupport(url) {
        try {
            const res = await App.api('open_url', url);
            if (res && res.success === false) {
                UI.toast('Não foi possível abrir o suporte.', 'warning');
            }
        } catch (e) {
            UI.toast('Suporte técnico pelo repositório do projeto.', 'info');
        }
    }
};
