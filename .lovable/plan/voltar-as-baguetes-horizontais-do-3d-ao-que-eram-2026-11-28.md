# Voltar as baguetes horizontais do 3D ao que eram

## O que aconteceu
Ontem, ao ajustar a foto para as baguetes verticais, duas mudanças mexeram também nas pranchas horizontais do 3D:

1. Nas madeiras únicas (White Oak, Maple, Walnut, Black, White), cada prancha ganhou uma régua levantada na frente e nas pontas. Antes, a prancha era lisa. É o ressalto estranho que aparece na sua captura.
2. No tipo Cathedral, as pranchas ganharam essa mesma régua nas combinações de duas cores. Antes, o Cathedral não tinha régua em nenhuma prancha.

As baguetes verticais não foram alteradas por essas mudanças e ficam exatamente como estão.

## O que vou fazer
- Madeiras únicas: prancha horizontal lisa de novo, em Bookshelf, Canto, U e Cathedral.
- Cathedral em duas cores: prancha de volta ao que era antes de ontem, sem a régua.
- Bookshelf, Canto e U em duas cores (ex.: White Oak / Black): sem mudança. A borda frontal na segunda cor já existia antes de ontem e continua.
- Baguetes verticais: sem mudança no 3D e na foto.
- Foto do passo 4: o texto do pedido não muda. Como a foto parte do desenho 3D, gero uma foto de teste em madeira única para confirmar que as verticais continuam salientes e sobrepostas às pranchas.
- A miniatura do checkout usa o mesmo 3D, então volta junto.

## Conferência
- Capturas do 3D antes/depois em madeira única e em duas cores, nos quatro tipos.
- Uma foto de teste no passo 4.
- Nada é publicado sem você pedir.

## Detalhes técnicos
- `src/components/Bookshelf3DView.tsx`: `showBaguetes` volta a `frameFinish && frameFinish !== finish` (revertendo 8e3995f). Isso só controla o `Board`; `ModuleBox`/`Baguete` (verticais) não dependem dele.
- `src/components/Cathedral3DView.tsx`: `Board` volta à caixa simples, sem `frameFinish` (revertendo a parte de a7cf383 e 8e3995f), preservando as mudanças de layout uneven de f3e0b6e.
- `src/lib/photo-render-request.ts` e seus testes: intocados.
- Regra de memória "Baguettes on every board" já corrigida.
