import { TopbarContextoService } from './topbar-contexto.service';

describe('TopbarContextoService', () => {
  it('começa vazio', () => {
    const servico = new TopbarContextoService();

    expect(servico.campanha()).toBeNull();
    expect(servico.ficha()).toBeNull();
  });

  it('guarda a campanha e a ficha, e limpa as duas', () => {
    const servico = new TopbarContextoService();
    servico.definirCampanha({ id: 5, nome: 'Turno da Noite', papel: 'MESTRE' });
    servico.definirFicha('Vera Salgado');

    expect(servico.campanha()?.nome).toBe('Turno da Noite');
    expect(servico.ficha()).toBe('Vera Salgado');

    servico.limpar();

    expect(servico.campanha()).toBeNull();
    expect(servico.ficha()).toBeNull();
  });
});
