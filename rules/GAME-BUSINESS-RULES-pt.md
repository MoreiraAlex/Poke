# Regras de Negócio do Jogo

Este documento descreve as regras de negócio (mecânicas de jogo) do projeto, sem detalhes técnicos de implementação.

## 1. Geração de Terreno e Mundo

### Objetivo
Criar um mundo diversificado e explorável com diferentes biomas e terreno procedural.

### Como funciona para o jogador
O mundo é dividido em chunks que são gerados dinamicamente conforme o jogador se move. Cada chunk possui um terreno com altura variável, bioma definido (Ocean, Jungle, Forest, Desert, Mountain, Snow) e características específicas como árvores, rochas, grama e recursos.

### Regras e restrições
- O terreno é gerado usando ruído simplex e seed fixa para garantir reproducibilidade.
- Os biomas são determinizados por ruído baseado na posição e transições suaves entre biomas adjacentes.
- Características como árvores, rochas e grama são distribuídas com base na frequência definida para cada bioma.
- Recursos coletáveis (como frutas e pedras para lançar) são gerados em posições válidas dentro do chunk.
- A água é presente em áreas onde a altura do terreno está abaixo do offset de água definido.

### Interação com outros sistemas
O terreno afeta o movimento do jogador e NPCs (colisão, altura para posicionamento). Os recursos gerados podem ser coletados pelo jogador para uso em combate ou cura. O bioma influencia quais tipos de árvores e rochas aparecem.

## 2. Navegação do Jogador

### Objetivo
Permitir que o jogador se mova livremente pelo mundo, explorando e interagindo com o ambiente.

### Como funciona para o jogador
O jogador pode caminhar, correr e dash (correr rápido por curto período consumindo stamina). A direção de movimento é relativa à câmera, permitindo movimento intuitivo baseado na visão do jogador.

### Regras e restrições
- O movimento é limitado por colisão com o terreno e objetos (árvores, rochas, etc.).
- O dash consome stamina e só pode ser ativado quando o jogador tem stamina suficiente.
- O jogador não pode se mover através de água profunda (altura abaixo do offset de água).
- A velocidade de movimento varia entre caminhar e correr com base na entrada de corrida.

### Interação com outros sistemas
O movimento afeta a fome/stamina (sistema de atributos). Colisão com o terreno é tratada pelo sistema de física. A câmera segue o jogador para fornecer contexto visual.

## 3. Sistema de Batalha

### Objetivo
Permitir que o jogador cause dano a inimigos e se defenda contra ataques.

### Como funciona para o jogador
O jogador pode lançar pedras (rock) que causam dano em impacto. O dano pode ser crítico baseado em sorte. O jogador também pode usar frutas para se curar ou curar aliados.

### Regras e restrições
- Lançar um item consome do inventário (bag) e requer stamina para alguns tipos de lançamento (como frutas).
- O dano causado é definido pelo efeito do item (valor fixo para pedras, porcentagem para frutas).
- O jogador só pode lançar quando não está em meio a outra ação (como dash) e quando o ataque não está em cooldown.
- Inimigos (NPCs) podem receber dano e serem eliminados quando seu HP chegar a zero.
- O jogador pode tomar dano de fontes ambientais ou de ataques de inimigos (não implementado atualmente, mas previsto).

### Interação com outros sistemas
O sistema de batalha consome recursos do inventário e afeta o stamina do jogador. O dano afeta o HP das entidades, ligando-se ao sistema de atributos. Efeitos visuais (texto de dano, partículas) são gerados pelo sistema de efeitos.

## 4. Sistema de Atributos

### Objetivo
Gerenciar os recursos vitais do jogador, como saúde (HP) e energia (stamina).

### Como funciona para o jogador
O jogador possui HP que diminui quando toma dano e aumenta quando cura (via frutas ou outros meios). O stamina diminui ao executar ações especiais (dash, lançar certos itens) e regenera automaticamente ao longo do tempo.

### Regras e restrições
- HP tem um valor máximo e não pode excedê-lo. Quando chega a zero, o jogador é derrotado.
- Stamina tem um valor máximo e regenera continuamente. Ações como dash e lançamento de frutas consomem stamina.
- A regeneração de stamina é contínua e não depende de ações do jogador.

### Interação com outros sistemas
O sistema de atributos é consumido pelos sistemas de movimento (dash) e batalha (lançamento de itens). Alterações no HP podem disparar eventos de derrota ou vitória.

## 5. Sistema de Progressão

### Objetivo
Permitir que o jogador evolua e melhore suas capacidades ao longo do tempo.

### Como funciona para o jogador
Atualmente, o jogo não possui um sistema de progressão formal. No entanto, coletar recursos e usar itens permite ao jogador sobreviver mais tempo e explorar mais áreas.

### Regras e restrições
- Não há nível de personagem ou árvore de habilidades implementada.
- A progressão é implícita através da sobrevivência e exploração do mundo.

### Interação com outros sistemas
O sistema de progressão seria alimentado pela coleta de recursos (sistema de coleta) e uso de itens (sistema de batalha e atributos).

## 6. Sistema de Criaturas

### Objetivo
Preencher o mundo com entidades não-jogador que ofereçam interação e desafio.

### Como funciona para o jogador
NPCs (Pokemon) aparecem aleatoriamente no mundo e se movem de forma aleatória (wander). Eles não atacam o jogador atualmente, mas podem ser alvos de lançamentos de itens.

### Regras e restrições
- NPCs são gerados em chunks durante a criação do terreno, em posições válidas (não em água, não sobre obstáculos).
- Cada NPC possui um padrão de movimento aleatório (wander) com raio e intervalo definidos.
- NPCs podem ser eliminados quando recebem dano suficiente (HP <= 0).
- NPCs não possuem comportamentos complexos como perseguição ou fuga (não implementado).

### Interação com outros sistemas
NPCs interagem com o sistema de batalha (podem receber dano) e com o sistema de movimento (possuidores de lógica de wander). Eles também são parte do mundo que o jogador pode explorar.

## 7. Sistema de Coleta de Recursos

### Objetivo
Permitir que o jogador recolha itens do ambiente para uso posterior.

### Como funciona para o jogador
O jogador coleta recursos automaticamente ao interagir com certos objetos? Atualmente, a coleta não é uma ação explícita do jogador. Em vez disso, recursos como pedras e frutas são gerados no mundo e podem ser usados diretamente pelo jogador a partir do inventário inicial (bag) ou coletados de instâncias no mundo? Observação: no código atual, o jogador começa com um inventário de pedras e frutas, e não há mecânica de coleta explícita. No entanto, o mundo gera instâncias de recursos (como pedras para lançar e frutas) que são adicionados à lista de recursos do mundo, mas não há mecânica para o jogador coletá-los para o inventário.

### Regras e restrições
- Recursos são gerados proceduralmente no terreno com base no bioma.
- Alguns recursos são projetados para serem usados como munição (pedras) ou consumíveis (frutas).
- O jogador começa com uma quantidade inicial de certos recursos no inventário.

### Interação com outros sistemas
O sistema de coleta alimenta o inventário do jogador, que é usado pelos sistemas de batalha e atributos. A geração de recursos está ligada ao sistema de geração de terreno.

## 8. Sistema de Spawn

### Objetivo
Determinar onde e quando entidades (jogador, NPCs, itens) aparecem no mundo.

### Como funciona para o jogador
O jogador spawn em uma posição fixa ao iniciar o jogo. NPCs spawn em posições aleatórias válidas dentro dos chunks conforme são gerados. Itens de recurso (pedras, frutas) são spawn como parte da geração do terreno e podem ser interagidos (lançados diretamente a partir do inventário, não coletados do mundo).

### Regras e restrições
- O spawn do jogador ocorre em uma coordenada pré-definida (5, 32, 5) no mundo.
- NPCs spawn apenas em biomas de Floresta e Junglia, em posições livres de obstáculos e acima da água.
- Itens de recurso são distribuídos em todo o mundo com frequência definida por bioma.

### Interação com outros sistemas
O sistema de spawn depende do sistema de geração de terreno para encontrar posições válidas. O spawn de NPCs afeta o sistema de criaturas.

## 9. Sistema de Itens

### Objetivo
Definir os objetos que o jogador pode usar para interagir com o mundo.

### Como funciona para o jogador
Itens possuem tipos de uso (como lançar) e efeitos (como causar dano ou curar). O jogador pode selecionar um item do inventário e usá-lo para realizar uma ação.

### Regras e restrições
- Cada item tem um ID, nome, tipo de uso, efeito (tipo e valor), custo de stamina (se aplicável) e representação visual.
- Itens só podem ser usados se o jogador tiver quantidade suficiente no inventário e stamina necessária (para alguns efeitos).
- Após o uso, a quantidade do item no inventário é decrementada.

### Interação com outros sistemas
O sistema de itens é consumido pelos sistemas de batalha (lançamento) e atributos (consumo de stamina). O inventário do jogador gerencia a posse de itens.

## 10. Sistema de Crafting

### Objetivo
Permitir que o jogador combine recursos para criar novos itens.

### Como funciona para o jogador
Atualmente, não há sistema de crafting implementado no jogo.

### Regras e restrições
- Não definido.

### Interação com outros sistemas
Não se aplica.

## 11. Economia do Jogo

### Objetivo
Gerenciar a troca e valor de recursos dentro do jogo.

### Como funciona para o jogador
Não há economia formal; o jogador coleta e usa recursos diretamente sem troca ou mercado.

### Regras e restrições
- Não há moeda ou sistema de troca.

### Interação com outros sistemas
Não se aplica.

## 12. Missões e Objetivos

### Objetivo
Dar propósito às ações do jogador no mundo.

### Como funciona para o jogador
Atualmente, não há missões ou objetivos definidos além da sobrevivência e exploração.

### Regras e restrições
- Não há sistema de missões.

### Interação com outros sistemas
Não se aplica.

## 13. Sistema de Dia-Noite e Clima

### Objetivo
Criar um ambiente dinâmico que muda ao longo do tempo, afetando a jogabilidade e a estética.

### Como funciona para o jogador
O mundo passa por ciclos de dia e noite que afetam a iluminação, a cor do céu e a neblina (fog). Isso muda a visibilidade e a aparência do ambiente.

### Regras e restrições
- O ciclo de dia tem duração fixa (1 hora por padrão, ajustável).
- A posição do sol e a intensidade da luz mudam suavemente ao longo do ciclo.
- A neblina (fog) ajusta sua densidade e cor com base na hora do dia e se o jogador está subaquático.

### Interação com outros sistemas
O sistema de dia-noite afeta a renderização (view) e pode influenciar sistemas que dependem de visibilidade (como stealth, não implementado).

## 14. Sistema de Efeitos Visuais

### Objetivo
Fornecer feedback visual para ações e eventos no jogo.

### Como funciona para o jogador
Quando ocorre um evento como impacto de projétil, cura ou dano, são gerados efeitos visuais como texto flutuante, partículas e explosões para comunicar o resultado ao jogador.

### Regras e restrições
- Efeitos visuais são gerados em resposta a eventos específicos (acerto de projétil, cura, etc.).
- Eles têm vida limitada e são removidos automaticamente após um tempo.
- Alguns efeitos são afetados pela gravidade e têm movimento próprio.

### Interação com outros sistemas
O sistema de efeitos é acionado pelos sistemas de batalha e atributos. Ele depende do sistema de renderização para exibição.

## 15. Sistema de Física e Colisão

### Objetivo
Garantir que entidades interajam de forma realista com o ambiente e entre si.

### Como funciona para o jogador
O jogador e NPCs não podem atravessar terreno sólido, árvores ou rochas. Eles colidem com essas entidades e são impedidos de mover-se através delas.

### Regras e restrições
- A física é simulada usando um engine de cabeça (Rapier) que trata colisão e resposta.
- Entidades são representadas como corpos rígidos ou controladores cinemáticos.
- A colisão com o terreno é tratada pelo engine de física, que ajusta a posição das entidades para evitar penetração.

### Interação com outros sistemas
O sistema de física é fundamental para o movimento (jogador e NPCs) e para o sistema de batalha (colisão de projéteis com alvos e terreno).

## 16. Sistema de Áudio (não implementado atualmente)

### Objetivo
Fornecer feedback sonoro para ações e eventos.

### Como funciona para o jogador
Não há áudio implementado no jogo atualmente.

### Regras e restrições
- Não definido.

### Interação com outros sistemas
Não se aplica.

Este documento resume as regras de negócio identificadas no projeto com base na análise do código e dos assets.