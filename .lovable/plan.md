# Voltar à vista frontal inicial do 3D

## Objetivo
Recuperar o enquadramento anterior da estante reta. A pessoa continua podendo girar o 3D para conferir a profundidade.

## Alteração
- Remover a inclinação inicial de 18° introduzida na última alteração.
- Restaurar a posição frontal e a altura anteriores, mantendo o cálculo de distância para a estante caber na tela.
- Preservar os controles de rotação e de redefinição da visualização.
- Substituir a regra de arquitetura que exige o ângulo inclinado pela preferência pela vista frontal.

## Fora do escopo
- Não alterar geometria, profundidades, baguetes, materiais, preços ou checkout.
- Não alterar o enquadramento de Corner, U-Surround ou Cathedral.
- Não redesenhar o comportamento de reposicionamento automático nesta reversão: ele volta a usar o enquadramento frontal anterior.
- Não publicar automaticamente.

## Verificação
- Conferir no celular e desktop a abertura, as mudanças de dimensões e a navegação entre etapas com a vista frontal restaurada.
- Conferir rotação manual e redefinição da visualização.
- Comparar módulos de 7″ e 14″ girando o modelo, sem mudar suas medidas.
- Executar os testes existentes do 3D e conferir a verificação automática do projeto.

## Detalhes técnicos
Em `src/components/Bookshelf3DView.tsx`, restaurar no ramo da estante reta de `CameraController` a posição `(0, totalHeight * 0.5 + targetYOffset, optimalDistance)`, mantendo o alvo atual. A versão anterior foi confirmada no histórico imediatamente anterior ao commit `f81de66`. Atualizar apenas a regra correspondente em `AGENTS.md`.
