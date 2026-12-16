# Profundidade correta dos módulos na foto realista

## O que encontrei

- A foto realista recebe hoje apenas duas medidas em texto: largura e altura total. A profundidade (Z) e a altura de cada prateleira não são enviadas.
- A imagem de referência enviada junto é quase frontal. Nela, as laterais dos módulos aparecem muito pouco, então a profundidade fica praticamente invisível.
- O pedido manda criar a foto em vista de três quartos. Como a referência é frontal e nenhuma profundidade é informada, o gerador inventa a profundidade — e tende a fazer módulos rasos.
- O 3D interativo usa a profundidade correta; o problema está só na foto.

## O que vou mudar

1. Enviar a profundidade e a altura de cada prateleira, fileira por fileira, de baixo para cima (ex.: "Fileira 1: 14″ de altura, 14″ de profundidade").
2. Dizer a proporção em palavras: quando a profundidade é igual à altura, a lateral do módulo é um quadrado; quando é menor, informar a razão exata. Para perfis escalonados, indicar quais fileiras são mais rasas.
3. Girar a câmera da imagem de referência da foto para o mesmo ângulo de três quartos pedido ao gerador, de modo que as laterais apareçam com a profundidade real e ele só precise copiar, não inventar.
4. Trocar a instrução de enquadramento para "mantenha exatamente o ângulo e a perspectiva da referência", em vez de pedir um novo ângulo.

## O que não muda

- O 3D interativo continua abrindo na vista frontal, como você pediu.
- A miniatura do checkout, o preço, as baguetes, os vãos abertos e o contato com o chão.
- A foto continua sendo gerada só por clique, com o mesmo modelo e custo.

## Verificação

- Testes do pedido da foto: profundidade e altura por fileira presentes, inclusive em perfil escalonado e Cathedral.
- Gerar fotos reais de uma estante com 14″ e outra com 7″ de profundidade e comparar lado a lado; conferir também um perfil escalonado.
- Conferir que a referência nova mantém a estante inteira no quadro em desenhos largos e estreitos.
- Não publico na loja sem você pedir.

## Detalhes técnicos

- `src/lib/photo-render-request.ts`: novo campo `rows: { height, depth }[]` em `PhotoRenderInput`; bloco `DEPTH` no prompt; linha COMPOSITION passa a preservar a câmera da referência.
- `src/lib/render-photo.functions.ts`: validar e limitar `rows` (até 12, números finitos em faixa plausível).
- `src/components/BookshelfConfigurator.tsx` (`handleGeneratePhoto`): enviar `shelves` (ou as fileiras do Cathedral) como `rows`.
- `src/lib/grounded-photo.ts` (`prepareGroundedPhoto`): câmera com yaw de cerca de 30° em torno do centro do móvel, distância recalculada a partir da largura projetada (x e z) para manter o enquadramento. Afeta somente a referência da foto.
- Atualizar testes em `src/lib/__tests__` e a regra do `AGENTS.md` sobre o pedido da foto (incluir medidas por fileira e câmera de três quartos na referência).
