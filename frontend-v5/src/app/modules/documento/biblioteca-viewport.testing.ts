/**
 * ui-47: a Biblioteca abre o último lido ao entrar quando lista e documento ficam lado a lado. O
 * jsdom tem 1024px e nenhum `matchMedia`; os testes que não são sobre isso fingem um celular (vista
 * única), em que a entrada fica na lista. Restaure com {@link restaurarViewport} no `afterEach`.
 */
export function simularViewport(celular: boolean): void {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: (consulta: string) => ({
      matches: celular && consulta.includes('max-width'),
      media: consulta,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }),
  });
}

export function restaurarViewport(): void {
  Reflect.deleteProperty(window, 'matchMedia');
}
