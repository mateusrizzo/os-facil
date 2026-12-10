import { Banner } from '../../components/Banner';
import { useIsOnline } from './network';

type Props = {
  pendingCount: number;
  hasSyncError: boolean;
};

export function SyncBanner({ pendingCount, hasSyncError }: Props) {
  const online = useIsOnline();

  const pendingText =
    pendingCount === 1 ? '1 alteração' : pendingCount > 1 ? `${pendingCount} alterações` : null;

  if (!online) {
    const message = pendingText
      ? `Sem internet. ${pendingText} ${pendingCount === 1 ? 'será enviada' : 'serão enviadas'} quando a conexão voltar.`
      : 'Sem internet. Você pode continuar registrando OS.';
    return <Banner message={message} />;
  }
  if (pendingText && hasSyncError) {
    return <Banner message={`Não foi possível enviar ${pendingText}. Tentando de novo.`} />;
  }
  if (pendingText) {
    return <Banner message={`Enviando ${pendingText}...`} />;
  }
  return null;
}
