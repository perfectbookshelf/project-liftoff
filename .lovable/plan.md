# Simplificar o customizador: remover Even/Uneven

## Decisão
Remover o seletor de todas as etapas e voltar ao **Even** como padrão para novos projetos. Projetos já salvos mantêm o layout escolhido, inclusive Uneven.

## Alterações
1. Remover os botões Even/Uneven sobre o 3D em todas as etapas e tipos.
2. Usar Even no primeiro acesso e ao reiniciar o projeto.
3. Preservar o layout de projetos salvos. Quando o projeto salvo não tiver esse valor, usar Even.
4. Manter a capacidade de representar Uneven nos projetos antigos, incluindo 3D, foto, resumo e pedido. Não alterar medidas, preços, materiais nem o fluxo de checkout.
5. Preservar Back/Next acima da barra de progresso, os depoimentos abaixo das escolhas e a experiência sem sticky. Não adicionar um controle substituto.

## Detalhes técnicos
- Em `BookshelfConfigurator.tsx`, o estado inicial, a restauração sem configuração e `handleReset` ainda usam Uneven. Atualizar esses padrões para Even e remover o grupo DOM `Module layout`.
- Manter `layoutMode` na persistência e nas chamadas existentes. `parseLayoutMode` já preserva valores válidos salvos.
- Atualizar os testes do padrão inicial e adicionar cobertura para reinício, restauração de Even/Uneven e configuração antiga sem layout. Manter os testes da geometria Uneven.
- Atualizar a regra de arquitetura que hoje exige o seletor sobre o preview.

## Verificação
- Testar telefone e desktop: os cinco passos não mostram o seletor; novos projetos e projetos reiniciados usam Even.
- Restaurar projetos salvos Even e Uneven e confirmar que o desenho não muda após recarregar.
- Conferir navegação, rolagem, depoimentos e ausência de sobreposição ou largura excedente.
- Exercitar a chegada ao checkout com uma única estante e conferir imagem e layout, sem realizar pagamento.
- Executar os testes afetados e verificar os erros de compilação.

## Publicação e resultado esperado
Publicar a alteração após as verificações e conferir o customizador na página da loja. O objetivo é retirar uma decisão extra e limpar o 3D; não prometer menos rolagem nem aumento de conversão. Comparações posteriores devem considerar a proporção de visitas que chegam ao Checkout, não apenas o número bruto.
