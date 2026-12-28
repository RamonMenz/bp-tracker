/** Recarrega em vez de remontar: também conserta o que falhou fora da tela, como o Firestore. */
export function reopenApp(): void {
  window.location.reload();
}
