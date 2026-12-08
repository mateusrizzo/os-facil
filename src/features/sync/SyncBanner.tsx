import { useValue } from '@legendapp/state/react';

import { Banner } from '../../components/Banner';
import { isOnline$ } from './network';

// Só aparece quando há algo a dizer: sem internet, ou alterações esperando envio.
export function SyncBanner({ pendingCount }: { pendingCount: number }) {
  const online = useValue(isOnline$);

  const pendingText =
    pendingCount === 1 ? '1 alteração' : pendingCount > 1 ? `${pendingCount} alterações` : null;

  if (!online) {
    const message = pendingText
      ? `Sem internet. ${pendingText} ${pendingCount === 1 ? 'será enviada' : 'serão enviadas'} quando a conexão voltar.`
      : 'Sem internet. Você pode continuar registrando OS.';
    return <Banner message={message} />;
  }
  if (pendingText) {
    return (
      <Banner message={`Enviando ${pendingText}...`} />
    );
  }
  return null;
}
