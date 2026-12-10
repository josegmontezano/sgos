# SIGST — preparação isolada para Hostinger VPS

Base: versão 2.0.40, commit bf14e50e0aac9e6268bc7f11ce05d739d0be00ae.
Esta branch não altera a produção Vercel nem o projeto Lombardi Saúde.
O SIGST continua usando exclusivamente o seu banco Neon atual e Neon Auth; não há serviço PostgreSQL novo, migração SQL ou volume de dados nesta composição.

## Antes de implantar
1. Conectar ao VPS Hostinger autorizado; verificar CPU, RAM, espaço, portas e proxy existente sem imprimir variáveis de ambiente ou senhas. Identificar a instalação Lombardi Saúde e preservar seus contêineres, volumes, banco, DNS e backups. Não executar seu compose nem seu entrypoint.
2. Escolher domínio/subdomínio próprio do SIGST, distinto do da clínica; confirmar porta local livre (18080 é apenas sugestão). Não abrir a porta da aplicação na internet.
3. Clonar esta branch em diretório exclusivo do SIGST. Criar .env.sigst com permissão 600, copiando .env.sigst.example e preenchendo SIGST_PUBLIC_ORIGIN e os segredos existentes EXCLUSIVAMENTE do SIGST por canal seguro. Não incluir .env em Git.
4. Construir/testar: docker compose -f compose.sigst.yaml build; docker compose -f compose.sigst.yaml up -d. Conferir GET http://127.0.0.1:18080/healthz. Usar exclusivamente o projeto compose sigst. Nunca executar docker system prune, compose down -v ou substituir o proxy existente.
5. Configurar um novo vhost HTTPS no proxy existente, sem substituir a configuração Lombardi Saúde. Preservar cabeçalho Host original. Se o proxy for contêiner, usar rede/proxy apropriados após inspeção; não expor o banco nem compartilhar redes com banco da clínica.
6. Acrescentar SOMENTE a nova origem HTTPS às origens permitidas de Neon Auth e Data API do SIGST, mantendo as origens atuais da Vercel. Validar autenticação, perfis, OS, estoque, relatórios e envio de e-mail autorizado. Não testar com dados fictícios no banco real sem autorização.
7. Manter a Vercel e seu cron de e-mail existentes durante a validação. Não instalar cron duplicado. Ajustar DNS somente do novo domínio após conferir a configuração; manter registros da Lombardi e e-mail intactos.
8. Verificar o acesso à Lombardi Saúde antes/depois sem alterar registros. Se houver problema, retirar somente a nova rota do SIGST e interromper exclusivamente seu contêiner; manter a Vercel ativa.

A preparação não equivale à implantação: testes no VPS, certificados, origens Neon, autenticação e e-mail ainda precisam ser validados.
