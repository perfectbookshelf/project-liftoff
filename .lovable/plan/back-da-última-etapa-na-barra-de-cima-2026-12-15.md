# Back da última etapa na barra de cima

## O que muda

Hoje a etapa Review esconde a barra de navegação e mostra um "← Back" pequeno no fim da página, depois do Checkout e do "Talk to us".

A barra de cima volta a aparecer na última etapa, com o Back no mesmo lugar das outras etapas — logo acima da barra de progresso. O "← Back" de baixo sai.

Na última etapa a barra fica só com o Back à esquerda. O lado direito fica vazio: não há "Next" depois do Review, e o Checkout continua sendo o botão grande abaixo.

Nada mais na última etapa se move: resumo, total, cupom, Checkout, garantia, "Talk to us", reviews e fotos continuam onde estão.

## Como

- `src/components/wizard/WizardShell.tsx`: na última etapa, renderizar apenas o botão Back na barra e não o "Next" desabilitado.
- `src/components/BookshelfConfigurator.tsx`: tirar `hideNav: true` da etapa Review e remover o botão "← Back" do fim do conteúdo.
- Retirar a opção `hideNav` da definição de etapa, que fica sem uso.

## Verificação

- Ajustar os dois testes que hoje usam o "← Back" de baixo da Review (`step2-visual`, `step2-persistence`) para usar o Back da barra.
- Teste novo: na Review existe um botão "Back" na barra de cima e não existe mais o "← Back" de baixo.
- Rodar os testes do configurador.
- Navegar no preview em 375px e 1280px: chegar à Review, conferir o Back acima da barra de progresso, clicar e voltar para a etapa Preview; conferir que não há Back no fim da página.

## Fora do escopo

Nenhuma mudança de preço, cupom, Checkout ou envio de pedido. Publicação na loja só se você pedir.
