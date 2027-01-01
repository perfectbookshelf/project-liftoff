# Medir a espera da foto Preview antes de alterar o botão

## Objetivo
Entender se a espera da foto faz as visitas desistirem ou se elas fecham a janela e continuam o customizador. Manter o Preview na posição atual, em todas as etapas onde já está disponível.

## O que foi confirmado
- A foto é gerada somente por clique; uma foto válida pode ser reaberta sem nova geração.
- Fechar a janela não cancela a geração. Alterar o projeto invalida a foto e descarta respostas antigas.
- O código não registra os momentos da geração como eventos próprios. O catálogo de eventos personalizados consultado também não retornou eventos nos últimos sete dias.
- O acompanhamento atual das etapas e do Checkout usa um fluxo separado. Ele será preservado, sem mover ou apagar seus registros.

## Medição proposta
Registrar os seguintes momentos, sem mudar a experiência:

| Momento | O que permite distinguir |
| --- | --- |
| Preview aberto | Nova geração ou reabertura de foto existente |
| Geração iniciada | Início da espera, incluindo a preparação da referência 3D |
| Foto pronta | Resposta aceita para o projeto atual, mesmo com a janela fechada |
| Foto exibida | Imagem carregada na janela aberta e página visível; não apenas resposta recebida |
| Erro | Falha na referência 3D, na geração ou no carregamento da imagem, sem enviar o texto do erro |
| Janela fechada | Fechamento pelo X ou fora da janela, durante espera, após sucesso ou após erro |
| Pedido invalidado | Projeto alterado enquanto a foto era gerada; não contar como falha ou abandono |
| Continuação | Navegação de etapa, chegada ao Review ou clique no Checkout depois de usar o Preview |

Cada geração terá um número sequencial temporário dentro da página para associar início, resultado e fechamento. Guardar a etapa, tipo de móvel, estado da janela e tempos decorridos. Os registros da própria visita permitem unir os eventos sem armazenar identidade pessoal.

## Como interpretar os resultados
- Mostrar tempo até a foto pronta separado do tempo até sua exibição, com mediana e percentil 90.
- Separar quem fecha durante a espera e continua, quem vê a foto e continua, erros e pedidos invalidados.
- Comparar celular e desktop e a etapa em que o Preview foi usado.
- Medir chegada ao Review e clique no Checkout na mesma visita, sem chamar clique de compra.
- Usar “sem continuação registrada após o Preview” para visitas sem ação posterior. Isso não prova que a espera causou abandono: bloqueio de medição, saída e perda de conexão também podem deixar registros incompletos.
- Não tentar classificar conexões como 4G ou 5G, pois essa informação não é confiável em todos os navegadores.
- Comparar quem usa e quem não usa Preview apenas como observação, não como prova causal.
- Separar testes feitos perto da publicação, excluir bots identificados e verificar picos automatizados antes de comparar taxas.

## Limites da mudança
- Não alterar posição, aparência, texto ou disponibilidade do botão.
- Não alterar a mensagem atual de espera nesta mudança.
- Não mudar modelo, resolução, preço ou quantidade de gerações.
- Não bloquear Next, Back ou Checkout e não cancelar geração ao fechar a janela.
- Não enviar e-mail, imagens, endereço da foto, configuração completa ou mensagens livres aos registros.
- Não criar painel novo nem modificar as tabelas do acompanhamento atual.

## Detalhes técnicos
- Inserir chamadas diretas de `window.__lovableEvents?.track?.(...)` nos caminhos existentes de `BookshelfConfigurator.tsx`, sem criar um segundo serviço de acompanhamento.
- Eventos propostos: `project.photo_preview_opened`, `project.photo_generation_started`, `project.photo_generation_ready`, `project.photo_preview_displayed`, `project.photo_preview_error`, `project.photo_preview_closed`, `project.photo_generation_invalidated` e `project.photo_preview_continued`.
- Propriedades limitadas: sequência numérica do pedido, etapa, tipo de móvel, origem da abertura, estado, categoria de erro, tipo de continuação, tempo de geração e tempo de janela aberta. Usar valores enumerados e números, nunca identificadores persistentes ou texto livre.
- Medir durações com relógio monotônico no navegador. Capturar a etapa de início, mesmo quando a visita navega durante a geração.
- Registrar exibição apenas quando a imagem carregar com a janela aberta e o documento visível; evitar duplicação na mesma abertura e registrar reaberturas separadamente.
- Registrar invalidação uma única vez quando houver pedido pendente e o projeto mudar; respostas antigas não podem emitir sucesso ou erro para o pedido novo.
- Eventos de continuação entram nos controles existentes, somente após uso do Preview. Preservar o acompanhamento atual de navegação e Checkout.
- Registrar os oito eventos no catálogo `.lovable/events.json`, com esquemas fechados e sem dados pessoais, e validar a compatibilidade com o coletor.
- A medição deve falhar silenciosamente sem interromper nenhuma ação do customizador.

## Verificação
Ampliar os testes existentes da foto para cobrir:
1. Uma geração por clique, sem duplicar início ou resultado.
2. Fechar durante a espera, continuar e receber a foto em segundo plano.
3. Reabrir foto válida sem nova geração e só registrar exibição após carregamento.
4. Erros de referência, geração e imagem separados.
5. Alterar o projeto durante a espera e ignorar resposta obsoleta.
6. Navegar até Review e clicar em Checkout após usar Preview.
7. Medição ausente ou com falha não bloquear o fluxo.

Conferir o comportamento em celular e desktop, usando respostas simuladas para não gerar fotos pagas nos testes. Validar os esquemas e os testes antes de publicar. Após publicação e uma interação de teste na versão publicada, confirmar a chegada dos eventos; testes locais não aparecem nos dados de visitas.

## Publicação e primeira leitura
A medição histórica não pode ser reconstruída com esses novos detalhes. Registrar a data de publicação e comparar as visitas posteriores. Fazer a primeira leitura após sete dias completos; se houver poucas visitas com geração, apresentar apenas os números observados e ampliar o período antes de recomendar uma mudança no botão.

A métrica principal do projeto é clientes que concluem o pagamento de uma estante configurada por mês. Estes eventos medem uso do Preview e cliques no Checkout, não confirmam pagamento; compras devem ser verificadas nos pedidos pagos da Shopify.
