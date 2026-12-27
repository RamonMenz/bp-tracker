/** O Android não deixa o app mostrar avisos: falta a permissão, ou ela foi retirada nas configurações. */
export class RemindersBlockedError extends Error {
  constructor() {
    super('Permita as notificações de lembrete nas configurações do aparelho.');
  }
}
