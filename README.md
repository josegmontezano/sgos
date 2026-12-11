# SIGST – Saúde Meriti

**Nome oficial:** Sistema Integrado de Gestão de Serviços Tecnológicos

**Sigla:** SIGST

**Slogan principal:** Conectando unidades, otimizando serviços com agilidade e eficiência.

**Mensagem institucional complementar:** Tecnologia, informação e soluções a serviço da saúde.

**Finalidade:** Gestão integrada de ordens de serviço e suporte tecnológico.

**Vinculação:** Secretaria Municipal de Saúde de São João de Meriti.

Identidade oficial SIGST padronizada no código, Vercel e painel Neon. Domínio oficial: https://sigst.vercel.app. O nome técnico do banco e os identificadores legados de conexão e compatibilidade permanecem preservados para evitar interrupção.

Aplicação em homologação, hospedada na Vercel, com PostgreSQL e Managed Better Auth na Neon. O Data API exige JWT e aplica RLS. Nenhuma senha de banco no frontend. Novas contas têm perfil pendente; o primeiro administrador deve ser aprovado por SQL somente após confirmar a identidade. Não inserir dados reais de pacientes antes de validação institucional. Os scripts antigos do Supabase são históricos e não devem ser executados no Neon.
