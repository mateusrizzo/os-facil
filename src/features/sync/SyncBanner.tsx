import { Banner } from '../../components/Banner';
import { useIsOnline } from './network';

type Props = {
  pendingCount: number;
  // true quando a última tentativa de sync falhou (servidor recusou, RLS, etc.).
  hasSyncError: boolean;
};

// Só aparece quando há algo a dizer: sem internet, alterações esperando envio,
// ou um envio que o servidor recusou.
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
  // Online, com pendência e erro: o envio está falhando. O retry continua, mas
  // o técnico precisa saber que não está tudo certo.
  if (pendingText && hasSyncError) {
    return <Banner message={`Não foi possível enviar ${pendingText}. Tentando de novo.`} />;
  }
  if (pendingText) {
    return <Banner message={`Enviando ${pendingText}...`} />;
  }
  return null;
}
