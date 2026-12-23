# Horizonte: o novo visual do Nous

Desenho de 22/12/2026, sobre o main `24be4c6` (2.11.0). **Aguardando a aprovação do
dono.** Nada do código do app mudou até aqui. Aprovado o desenho, cada etapa ganha
o seu plano de implementação em `docs/superpowers/plans/`.

Maquete: `C:\dev\pessoal\nous-teste\fundos-2026-12-22\nous-fundos.html` (fora do git).

## Por quê

O dono acha o visual atual ruim: tudo compete pela atenção, o dourado está em toda
parte e cada ferramenta tapa a conversa. A primeira maquete foi recusada (cor e
coruja nova). Da segunda rodada saiu a Horizonte: uma paisagem na tela toda, painéis
de vidro e a coruja original dentro do sol. Depois vieram mais dez paisagens.

## O que o dono decidiu

- A direção é a Horizonte, com a coruja original e a posição das coisas da maquete.
- Ficam os 11 fundos: Serra, Galáxia, Floresta, Cidade, Cyberpunk, Faroeste, Fundo do
  mar, Aurora boreal, Japão, Praia e Vulcão.
- Os fundos substituem as sete paletas (Ouro, Pitaya, Maracujá, Melancia, Ametista e
  Sol, Céu e Flamingo, Mata).

O resto deste documento é proposta, a confirmar na aprovação.

## Objetivos

1. O Nous de verdade fica com a cara da maquete, nos 11 fundos.
2. Trocar o fundo muda tudo junto: chat, ferramentas, Nous Code, celular, tela de
   carregamento, relatórios, terminal e barra de título da janela.
3. Nenhuma função de hoje some.
4. Cada etapa pode ser usada sozinha. Se o dono parar na primeira, o app está inteiro.

## Fora

- Interface própria no lugar do Open WebUI.
- Fundo com foto da pessoa, fundo animado e troca automática pela hora do dia.
- Mudança nos serviços (memória, agenda, busca, motor) além da rota `/aparencia`.
- O que o plano da 2.12 (`PLANO-AGENTE-COMPUTADOR.md`) já cobre.

## O que não pode acontecer

- Texto difícil de ler sobre a paisagem.
- Perder conversa, memória, documento ou configuração na atualização.
- A tela deixar o modelo mais lento de forma perceptível.
- Uma atualização do Open WebUI deixar a tela sem uso: se um encaixe falhar, aparece
  a tela normal do Open WebUI com as cores do fundo.
- Pedido à internet para desenhar a tela.

## Caminhos considerados

| Caminho | A favor | Contra |
|---|---|---|
| **A. Por etapas, sobre o Open WebUI (escolhido)** | Usa o que já existe: `custom.css`, `loader.js`, módulos e testes de tela. Cada parte entra em uso quando fica pronta | Menu e campo de texto dependem da estrutura do Open WebUI |
| B. Interface própria | Controle total | Refazer histórico, anexos, voz, edição, versões de resposta e busca |
| C. Só trocar cores e fundo | O mais rápido | As ferramentas continuam tapando a conversa e o painel continua cheio |

O caminho A foi a recomendação desde a primeira rodada. O C é a etapa 1 do A.

## Como fica

### Fundo e cores

`branding/paletas.json` dá lugar a `branding/fundos.json`. O gerador, as duas folhas
de estilo e a rota `/aparencia` continuam, com os 11 fundos no lugar das 7 paletas.

- **Nomes internos ficam.** As variáveis `--nous-*` e o atributo `data-nous-paleta`
  são lidos por mais de 30 arquivos. Trocar só os valores evita mexer em todos. Entram
  variáveis novas para vidro, imagem, astro, brilho e coruja.
- **O fundo decide o claro ou escuro.** Serra, Floresta, Cidade, Faroeste, Japão e
  Praia são claros; Galáxia, Cyberpunk, Fundo do mar, Aurora e Vulcão são escuros. O
  seletor Claro/Escuro/Sistema e o botão de sol e lua saem.
- **"Tema escuro" e "tema claro" no chat continuam valendo:** vão para o último fundo
  escuro ou claro usado; na primeira vez, Galáxia ou Serra.
- **Cada fundo claro ganha também um jogo de cores escuro,** para o Nous Code, o
  terminal e o carregamento, que são sempre escuros.
- **Quem atualiza começa na Serra.** O `monitor/aparencia.py` já troca um id que não
  existe mais pelo padrão, e o padrão passa a ser `serra`. Um aviso na primeira
  abertura mostra onde escolher outro.
- **Imagens no repo:** `branding/fundos/`, cerca de 2 MB, mais a letra Instrument Sans.
  O programa que pinta as cenas vai junto, em `branding/fundos/gerar/`.
- **Só o fundo em uso é carregado.** As miniaturas carregam ao abrir a Aparência.

### Abertura

- Frase do dia no lugar do painel "Seu Nous", feita com a agenda (`/today`), sem usar
  modelo: saudação, próximo compromisso e o que mais houver, com cada item clicável.
  Sem compromissos ou com a agenda desligada, fica só a saudação com uma dica.
- Coruja original dentro do astro de cada fundo. O anel de uso da placa sai da coruja.
- Campo de texto, atalhos e Conversa privada como na maquete.

### Menu

Igual ao da maquete: Nova conversa e Procurar em cima; Agenda, E-mail, Documentos,
Imagens e Código; depois as conversas, e Ajustes no pé. O resto continua a um passo:

| Hoje, no painel | Vai para |
|---|---|
| Documentos, Formulários | Documentos |
| Galeria, Editar fotos | Imagens |
| Agenda, E-mail, Código | Lugar próprio no menu |
| Pesquisas, Comparar, Habilidades | `Ctrl+K` e pedido no chat |
| Modelos, Voz, Celular, Telegram e WhatsApp, Diagnóstico | Ajustes |
| O que eu sei de você | Ajustes, em Memória |
| Aparência | Ajustes, em Aparência |
| Uso e liberação da placa de vídeo | Ajustes, em Este computador; aviso no campo de texto quando faltar memória |

O `Ctrl+K` já é a busca de conversas do Open WebUI. A janela nova junta ferramentas e
conversas no mesmo lugar, para não perder essa busca.

### Ferramentas ao lado

As ferramentas passam a abrir numa folha à direita, com a conversa visível. Oito já
usam a mesma peça (`NousUI.dialogo`, em `_base.js`): mudar a peça muda as oito. Agenda,
escrita, loja, voz, galeria e memória têm janela própria e passam uma a uma.

- Abaixo de 1100 px de largura, a folha cobre a conversa e tem um botão de voltar.
- Editor de fotos, assistente de primeiro uso, confirmações e foto ampliada continuam
  por cima, porque precisam da tela toda ou de uma resposta.
- Ao lado, a folha não prende o foco nem bloqueia a conversa. `Esc` fecha.

### Modelos

Rápido, Equilibrado e Caprichado, com o nome técnico embaixo. A loja já sabe o que cabe
na máquina; os três nomes apontam para modelos **já instalados**. Sem três opções,
aparecem só as que existem. A lista completa continua em "Todos os modelos".

### Acabamento

- Acentos nos textos que não têm ("Versoes", "Sua maquina", "Diagnostico").
- Ícones no lugar dos emojis da interface. Os que a pessoa ou o modelo escreve ficam.
- Fontes locais no lugar do Google (`branding/nous-gold.css:12`,
  `code/ide/index.html:8-9`). Cinzel sai.

## Vidro e placa de vídeo

Medido em 22/12/2026 na RX 9070 XT, com a maquete no Chrome a 2560×1440:

| Situação | Uso da placa | Memória de vídeo da página |
|---|---|---|
| Parado, com vidro | 0,0% | 125 MB |
| Texto chegando, com vidro | 0,4% | 190 MB |
| Texto chegando, sem vidro | 0,7% | 181 MB |

Essa medida, só da maquete, enganou. Em 23/12/2026, no Nous de verdade, com um modelo de
14B respondendo na mesma placa e na mesma resolução (fundo Cyberpunk):

| Tela | Placa com o texto chegando | Memória de vídeo da página | Velocidade do modelo |
|---|---|---|---|
| Antiga | 6% | 169 MB | 16,37 tokens/s |
| Nova, desfoque ao vivo (descartada) | 29% | 270 MB | 16,04 tokens/s |
| Nova, paisagem já desfocada | 9% | 213 MB | 16,26 tokens/s |
| Nova, painéis sem transparência | 7% | 203 MB | 16,31 tokens/s |

Parada, a tela usa 0% em todos os casos. São duas ou três respostas por linha. O desfoque
ao vivo era refeito a cada palavra, em todos os painéis; como atrás deles só há a paisagem
parada, eles agora mostram uma cópia dela já desfocada (`branding/fundos/gerar/vidro.py`).
As janelas que abrem por cima de texto continuam com o desfoque ao vivo.

Haverá em Aparência a opção **Painéis sem transparência**, que tira o desfoque. Ela
também liga sozinha quando o Windows está com os efeitos de transparência desligados.

## Etapas

### Etapa 1: cores, fundos e letra

`fundos.json`, gerador, imagens, `nous-gold.css`, seletor com miniaturas, `/aparencia`,
Nous Code, celular, carregamento, relatórios, terminal e barra de título. Letra local,
acentos e ícones. O painel "Seu Nous" ainda existe, já em vidro.

As fotos do README continuam as antigas até a etapa 2, que muda a tela inicial de novo;
trocar as fotos e a legenda "Branco e dourado" antes de lançar a 3.0.0.

**Pronta quando:** os 11 fundos passam no teste de leitura nas telas principais, não há
pedido à internet e a velocidade do modelo não muda além da variação da medida.

### Etapa 2: abertura, menu e modelos

Frase do dia, coruja no astro, menu de cinco lugares, Ajustes, `Ctrl+K` e os três nomes
de modelo. O painel "Seu Nous" sai. Tour e lições passam a apontar para os lugares novos.

**Pronta quando:** cada item da tabela do menu abre pelo caminho novo e os comandos do
chat ("abre a loja") continuam funcionando.

### Etapa 3: ferramentas ao lado

Primeiro a peça comum, depois as janelas próprias, uma por vez.

**Pronta quando:** dá para conversar com cada ferramenta aberta, e nada digitado se
perde ao abrir, fechar ou estreitar a janela.

## Testes

- **Leitura:** contraste de 4,5:1 medido nos pontos reais da tela, com a imagem atrás. O
  teste atual (`tests-tela/ajuda.js`) só soma cores lisas e não enxerga a paisagem.
- **Tela:** `tests-tela` nos 11 fundos, em 1920, 1280 e 390 px. `paletas.spec.js` vira
  `fundos.spec.js`. Usa o Open WebUI de teste, na porta 8082, nunca o instalado.
- **Encaixes:** um teste confere que os pontos do Open WebUI que usamos existem e outro
  retira um deles e confere que a tela continua utilizável.
- **Rede:** o teste falha se a tela pedir qualquer endereço fora do computador.
- **O de sempre:** `tools\lint.ps1` e `npm test` em `code/`.

## Versão e convivência com a 2.12

O número 2.12 é do agente no computador, já aprovado. O Horizonte vira a **3.0.0**, com
uma versão de teste por etapa. Os dois mexem em lugares diferentes, menos em
`code/aparencia.ts`, `code/cli/` e `code/ide/`. Cada um fica no seu ramo e quem entrar
depois acerta esses arquivos.

Trabalho em ramo e pasta separados do main. As mudanças não salvas em commit que estão
no main (imagens, motor e documentos) não são deste trabalho e não são tocadas. Commit
local por tarefa; envio ao GitHub, versão e instalação no computador só com o ok do dono.

## Riscos

| Risco | O que fazemos |
|---|---|
| Open WebUI muda por dentro | Versão fixa (0.12.3), teste de encaixes e tela normal como reserva |
| Paisagem atrapalha conversa longa | Conversa sobre vidro mais fechado, como na maquete |
| Fundo claro com ferramenta sempre escura (Nous Code) | Jogo de cores escuro próprio de cada fundo |
| Alguém não acha uma ferramenta | `Ctrl+K`, pedido no chat e tour refeito |
| O dono quer voltar atrás | A 2.11.0 continua instalável e lê os mesmos dados; a escolha de fundo desconhecida vira Ouro nela |

## Escolhas minhas, para o dono conferir

1. O fundo decide o claro ou escuro, e o seletor separado sai.
2. Quem atualiza começa na Serra.
3. O anel de uso da placa sai da coruja e vai para Ajustes.
4. Pesquisas, Comparar e Habilidades ficam só no `Ctrl+K` e no pedido por texto.
5. O nome da versão é 3.0.0.
