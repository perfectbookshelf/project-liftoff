# Mensagem de espera do preview fotorealista

## Objetivo
Informar a espera estimada durante a geração da foto e deixar claro que a pessoa pode continuar usando o configurador.

## Alteração
- Na janela de preview, enquanto a foto estiver sendo gerada, manter o indicador e o título “Rendering photorealistic preview…” e acrescentar exatamente: “Usually takes 10–20 seconds. You can close this and keep designing.”
- Exibir a mensagem apenas no estado de geração; não mostrá-la quando a foto estiver pronta ou houver erro.
- Preservar o fechamento da janela, a geração em segundo plano, a reabertura pelo botão Preview e toda a lógica atual.

## Fora do escopo
- Não criar contagem regressiva nem barra de progresso.
- Não alterar o modelo, a resolução, o formato da imagem, o custo ou o tempo de geração.
- Não alterar preços, checkout ou publicar automaticamente.

## Verificação
- Conferir a mensagem durante uma geração no celular e no desktop.
- Fechar a janela durante a geração, continuar navegando e reabrir a foto pelo Preview.
- Confirmar que a mensagem desaparece nos estados de foto pronta e erro.
- Executar os testes do configurador relacionados ao preview e conferir a verificação automática do projeto.

## Detalhes técnicos
Alterar somente o bloco `photoStatus === "loading"` em `src/components/BookshelfConfigurator.tsx`, acrescentando o texto secundário ao indicador existente. Não criar teste de copy; reutilizar os testes de comportamento do preview.
