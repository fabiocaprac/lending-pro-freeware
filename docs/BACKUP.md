# Backup do Prazo Certo

## O que o backup guarda

Cada backup é uma pasta `backup_AAAAMMDD_HHMMSS_microssegundos` com três
arquivos: o banco SQLite (`.db`, cópia consistente incluindo o WAL), uma
exportação em Excel (`.xlsx`) e os dados brutos em JSON (`.json`),
incluindo modelos e histórico de cobranças do WhatsApp.

## Backup automático fora da instância

O comando abaixo cria o backup e copia a pasta para um destino **fora**
do volume da instância, mantendo só os últimos 30:

    PRAZO_CERTO_BACKUP_DEST=/srv/backups/prazocerto-loja-a \
    PH_LENDING_DATA_DIR=/var/lib/prazocerto/loja-a \
      python3 backup.py --agendado --manter 30

Sem destino configurado, o backup fica só dentro da instância e o
comando avisa isso no retorno — não conte com ele como cópia externa.

### Com Docker Compose (recomendado na VPS)

    COMPOSE_PROJECT_NAME=prazocerto-loja-a \
      PRAZO_CERTO_BACKUP_DEST=/srv/backups/prazocerto-loja-a \
      docker compose --profile backup up -d

O serviço `backup` roda uma vez por dia e grava na pasta do servidor
indicada em `PRAZO_CERTO_BACKUP_DEST`.

### Com cron no servidor

    15 3 * * * cd /opt/prazo-certo && PRAZO_CERTO_BACKUP_DEST=/srv/backups/loja-a PH_LENDING_DATA_DIR=/var/lib/prazocerto/loja-a python3 backup.py --agendado --manter 30 >> /var/log/prazo-certo-backup.log 2>&1

## Tirar do servidor (obrigatório para valer como backup)

A pasta de destino no mesmo servidor protege contra erro de operação,
não contra perda do servidor. Sincronize essa pasta para outro lugar
com a ferramenta que a loja já usa (rclone para nuvem, rsync para outro
servidor, etc.), com credenciais fora do repositório. Exemplo de forma
(sem credencial nenhuma aqui):

    rclone sync /srv/backups/prazocerto-loja-a remoto:backups/prazocerto-loja-a

## Testar a restauração (sem tocar no banco ativo)

    PH_LENDING_DATA_DIR=/var/lib/prazocerto/loja-a \
      python3 backup.py --verificar backup_20261216_031500_000000

Isso copia o banco do backup para uma pasta temporária, roda a
verificação de integridade do SQLite e conta os registros das tabelas
principais. Rode depois de configurar o agendamento e de tempos em
tempos: backup que nunca foi testado não é backup.

## Restaurar de verdade

Pela tela de Configurações (lista de backups) ou pela API
`restore_backup`. Antes de substituir o banco ativo, o sistema cria um
backup de segurança do estado atual. Na edição de demonstração a
restauração fica desativada.
