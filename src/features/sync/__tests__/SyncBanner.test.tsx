import { render, screen } from '@testing-library/react-native';

import { isOnline$ } from '../network';
import { SyncBanner } from '../SyncBanner';

// O banner só lê isOnline$; a store das OS não é usada aqui.
jest.mock('../../service-orders/store', () => ({ getServiceOrders$: jest.fn() }));

beforeEach(() => {
  isOnline$.set(true);
});

describe('SyncBanner', () => {
  it('não aparece online e sem pendências', async () => {
    await render(<SyncBanner pendingCount={0} hasSyncError={false} />);

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('offline avisa que dá para continuar registrando', async () => {
    isOnline$.set(false);
    await render(<SyncBanner pendingCount={0} hasSyncError={false} />);

    expect(screen.getByText('Sem internet. Você pode continuar registrando OS.')).toBeOnTheScreen();
  });

  it('offline com pendências diz quantas serão enviadas', async () => {
    isOnline$.set(false);
    await render(<SyncBanner pendingCount={2} hasSyncError={false} />);

    expect(
      screen.getByText('Sem internet. 2 alterações serão enviadas quando a conexão voltar.'),
    ).toBeOnTheScreen();
  });

  it('online com pendência mostra o envio em andamento', async () => {
    await render(<SyncBanner pendingCount={1} hasSyncError={false} />);

    expect(screen.getByText('Enviando 1 alteração...')).toBeOnTheScreen();
  });

  it('online com pendência e erro avisa que o envio falhou', async () => {
    await render(<SyncBanner pendingCount={1} hasSyncError />);

    expect(
      screen.getByText('Não foi possível enviar 1 alteração. Tentando de novo.'),
    ).toBeOnTheScreen();
  });

  it('offline com erro mostra só o aviso de sem internet', async () => {
    isOnline$.set(false);
    await render(<SyncBanner pendingCount={1} hasSyncError />);

    expect(
      screen.getByText('Sem internet. 1 alteração será enviada quando a conexão voltar.'),
    ).toBeOnTheScreen();
  });
});
