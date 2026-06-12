/**
 * Sistema de eventos.
 * Eventos são fatos tipados que comunicam ocorrências únicas e efeitos colaterais.
 * Cada evento deve ser processado exatamente uma vez por sistemas interessados.
 */

// Fila de eventos a serem processados
const eventQueue = [];

/**
 * Tipo de evento para dano causado.
 * @typedef {Object} DamageEvent
 * @property {string} type - Sempre 'damage-dealt'
 * @param {Object} target - A entidade que recebeu o dano
 * @param {number} amount - A quantidade de dano aplicada
 * @param {boolean} isCritical - Se o dano foi crítico
 */

/**
 * Emite um evento de dano causado.
 * @param {Object} target - A entidade alvo
 * @param {number} amount - A quantidade de dano
 * @param {boolean} isCritical - Se o dano foi crítico
 */
export function emitDamageDealt(target, amount, isCritical) {
  eventQueue.push({
    type: 'damage-dealt',
    target,
    amount,
    isCritical,
    timestamp: Date.now(), // For debugging, but in game we might use frame count
  });
}

/**
 * Tipo de evento para entidade morta.
 * @typedef {Object} EntityDiedEvent
 * @property {string} type - Sempre 'entity-died'
 * @param {Object} entity - A entidade que morreu
 */
export function emitEntityDied(entity) {
  eventQueue.push({
    type: 'entity-died',
    entity,
    timestamp: Date.now(),
  });
}

/**
 * Processa todos os eventos na fila.
 * Esta função deve ser chamada uma vez por tick do jogo (na fase de eventos).
 * @param {Function} handleEvent - Função que será chamada para cada evento
 */
export function processEvents(handleEvent) {
  // Processa todos os eventos na fila
  while (eventQueue.length > 0) {
    const event = eventQueue.shift();
    handleEvent(event);
  }
}

/**
 * Limpa a fila de eventos (útil para testes ou reset).
 */
export function clearEventQueue() {
  eventQueue.length = 0;
}