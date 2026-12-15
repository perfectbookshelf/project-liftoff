# Preview fotorealista discreto em todas as etapas

## Objetivo
Disponibilizar a mesma experiência de foto realista da etapa 4 por um pequeno botão “Preview” junto ao 3D, em todas as cinco etapas, sem acrescentar altura à página ou uma escolha obrigatória.

## Proposta
- Colocar “Preview” com um pequeno ícone no canto inferior da área do 3D, sem cobrir o móvel ou os controles de rotação.
- Manter aparência discreta, mas área de toque confortável no celular e foco visível para teclado.
- Substituir o cartão grande da etapa 4 pelo mesmo botão compartilhado. Não duplicar chamadas nem acrescentar outra imagem à página que aumente a rolagem.
- Ao clicar, gerar a foto da configuração atual e abrir a visualização já utilizada. Ao fechar, continuar na mesma etapa com todas as escolhas preservadas.
- Se já houver uma foto válida da configuração atual, abrir essa foto sem gerar novamente. Manter a ação explícita para gerar outra foto dentro da visualização.
- Não gerar automaticamente ao trocar tipo, tamanho, prateleiras ou madeira. A foto é opcional e nunca bloqueia Next ou Checkout.
- Durante a geração, mostrar o estado no botão e na visualização, impedindo solicitações simultâneas. Em caso de erro, permitir tentar novamente.
- Quando o navegador não suporta o 3D, informar por que a foto está indisponível, sem impedir o restante do fluxo.

## Detalhes técnicos
- Reutilizar `handleGeneratePhoto`, os estados de foto e a visualização existentes em `BookshelfConfigurator.tsx`.
- Inserir o controle na área compartilhada `preview`, usada pelas cinco etapas, em vez de repetir um botão por etapa.
- Preservar a associação entre foto e revisão da configuração e o descarte de resultados obsoletos.
- Manter os tipos atualmente admitidos por `isPhotoRenderType`; esta alteração não amplia a geração para tipos ainda não suportados.
- Não alterar o fornecedor de imagens, prompts de baguetes e vãos, preços, coleta de e-mail, checkout ou imagem do pedido.

## Verificação
- Conferir as cinco etapas no celular a 375px e no desktop a 1280px: botão perto do 3D, sem sobreposição e sem aumento da altura da página.
- Testar geração por clique, reabertura sem nova geração, regeneração explícita, alteração de configuração durante uma solicitação e tratamento de erro.
- Conferir que fechar a foto preserva a etapa e que navegar ou continuar ao Checkout não depende dela.
- Validar testes e verificações do projeto antes de publicar; geração real de imagem apenas por clique explícito de teste.

## Expectativa
O botão facilita imaginar o projeto pronto sem desviar a pessoa para outra etapa. Uma melhora de conversão é uma hipótese, não um resultado garantido.
