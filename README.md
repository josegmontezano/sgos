# SGOS — Gestão de Ordens de Serviço

Aplicação em homologação, hospedada na Vercel, com PostgreSQL e Managed Better Auth na Neon. O Data API exige JWT e aplica RLS. Nenhuma senha de banco no frontend. Novas contas têm perfil pendente; o primeiro administrador deve ser aprovado por SQL somente após confirmar a identidade. Não inserir dados reais de pacientes antes de validação institucional. Os scripts antigos do Supabase são históricos e não devem ser executados no Neon.
