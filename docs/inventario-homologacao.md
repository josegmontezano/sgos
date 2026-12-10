# Inventário – homologação (fase inicial)
- Migração: sql/2026-12-10-stock-movements.sql; aplicar exclusivamente ao banco de homologação primeiro.
- Nunca autenticar uma prévia contra a base de produção. Configurar Data API e Auth próprios de homologação antes de abrir a interface.
- Validar contagens, isolamento TI/Dados, gestor por CNES, bloqueio de movimentação concorrente, aceite, divergência, cancelamento, termos e edição de metadados.
- Preserva registros legados; não atribui propriedade, série, patrimônio ou localização desconhecidos. O fluxo formal complementa a planilha existente.
- Pendências: importação Excel, categorias recolhíveis, campanhas de conferência, garantias, fornecedores, estoque mínimo, notificação ativa, QR e OS ligados à mesma linha de estoque, demais campos e relatórios. Não publicar antes da homologação.