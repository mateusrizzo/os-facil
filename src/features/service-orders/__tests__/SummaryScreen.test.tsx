import { observable } from '@legendapp/state';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { ServiceOrder } from '../schema';
import { SummaryScreen } from '../SummaryScreen';

const mockStore$ = observable<Record<string, ServiceOrder>>({});
jest.mock('../store', () => ({ getServiceOrders$: () => mockStore$ }));

const mockRouter = { push: jest.fn(), dismissTo: jest.fn() };
jest.mock('expo-router', () => ({
  Stack: { Screen: () => null },
  useRouter: () => mockRouter,
}));

function order(fields: Partial<ServiceOrder>): ServiceOrder {
  return {
    id: 'os-1',
    deleted: false,
    client_name: 'Cliente',
    client_phone: null,
    address: 'Rua A, 1',
    description: '',
    status: 'done',
    scheduled_at: null,
    paid_at: null,
    completed_at: null,
    total_cents: 143000,
    ...fields,
  };
}

beforeEach(() => {
  mockStore$.set({});
  jest.clearAllMocks();
});

describe('SummaryScreen', () => {
  it('sem OS mostra o estado vazio com o botão de criar', async () => {
    await render(<SummaryScreen />);

    await fireEvent.press(screen.getByRole('button', { name: 'Criar primeira OS' }));
    expect(mockRouter.push).toHaveBeenCalledWith('/orders/new');
  });

  it('mostra o a receber e volta para a lista com o filtro', async () => {
    mockStore$.set({ 'os-1': order({}) });
    await render(<SummaryScreen />);

    expect(screen.getByText('R$ 1.430,00')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('link', { name: '1 OS sem pagamento' }));
    expect(mockRouter.dismissTo).toHaveBeenCalledWith({
      pathname: '/',
      params: { filter: 'toReceive' },
    });
  });

  it('troca para a semana e o gráfico lê os 7 dias', async () => {
    mockStore$.set({ 'os-1': order({}) });
    await render(<SummaryScreen />);

    await fireEvent.press(screen.getByRole('radio', { name: 'Semana' }));

    expect(screen.getByText('Recebido por dia')).toBeOnTheScreen();
    expect(screen.getByRole('image').props.accessibilityLabel).toMatch(
      /^Recebido por dia: segunda R\$ 0,00, terça .* domingo R\$ 0,00$/,
    );
  });
});
