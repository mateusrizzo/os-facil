import { fireEvent, render, screen } from '@testing-library/react-native';

import { ScreenState } from '../ScreenState';

describe('ScreenState', () => {
  it('carregando mostra o indicador e a mensagem', async () => {
    await render(<ScreenState kind="loading" message="Carregando suas OS..." />);

    expect(screen.getByLabelText('Carregando')).toBeOnTheScreen();
    expect(screen.getByText('Carregando suas OS...')).toBeOnTheScreen();
  });

  it('vazio mostra o título e a ação de criar', async () => {
    const onAction = jest.fn();
    await render(
      <ScreenState
        kind="empty"
        title="Nenhuma OS ainda"
        actionLabel="Criar primeira OS"
        onAction={onAction}
      />,
    );

    expect(screen.getByRole('header', { name: 'Nenhuma OS ainda' })).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Criar primeira OS' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('erro chama "Tentar de novo" ao tocar', async () => {
    const onRetry = jest.fn();
    await render(
      <ScreenState
        kind="error"
        title="Algo deu errado"
        message="Não foi possível carregar suas OS."
        actionLabel="Tentar de novo"
        onAction={onRetry}
      />,
    );

    expect(screen.getByText('Não foi possível carregar suas OS.')).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole('button', { name: 'Tentar de novo' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('sem ação, não mostra botão', async () => {
    await render(<ScreenState kind="empty" title="Nenhuma OS encontrada" />);

    expect(screen.queryByRole('button')).toBeNull();
  });
});
