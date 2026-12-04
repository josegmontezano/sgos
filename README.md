# CTIS – Saúde Meriti

**Nome oficial:** Central de Tecnologia e Informação em Saúde

**Slogan:** Tecnologia, informação e conectividade a serviço da saúde.

**Vinculação:** Secretaria Municipal de Saúde de São João de Meriti.

Identidade pública atualizada; infraestrutura e endereços históricos preservados.

Aplicação em homologação, hospedada na Vercel, com PostgreSQL e Managed Better Auth na Neon. O Data API exige JWT e aplica RLS. Nenhuma senha de banco no frontend. Novas contas têm perfil pendente; o primeiro administrador deve ser aprovado por SQL somente após confirmar a identidade. Não inserir dados reais de pacientes antes de validação institucional. Os scripts antigos do Supabase são históricos e não devem ser executados no Neon.
