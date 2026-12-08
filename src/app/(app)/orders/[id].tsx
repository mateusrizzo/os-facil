import { useLocalSearchParams } from 'expo-router';

import { OrderFormScreen } from '../../../features/service-orders/OrderFormScreen';

export default function EditOrder() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <OrderFormScreen id={id} />;
}
