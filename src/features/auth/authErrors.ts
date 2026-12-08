import { z } from 'zod';

// Validação antes de chamar o servidor.
export const credentialsSchema = z.object({
  email: z.email('Digite um e-mail válido, como nome@exemplo.com.'),
  password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres.'),
});

export type Credentials = z.infer<typeof credentialsSchema>;

// O que importa do erro do Supabase Auth para escolher a mensagem.
type AuthErrorLike = { code?: string; name?: string; status?: number };

// Traduz o erro do Supabase Auth para uma mensagem em português que diga o que fazer.
export function authErrorMessage(error: AuthErrorLike): string {
  // Sem conexão: o supabase-js usa AuthRetryableFetchError com status 0.
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) {
    return 'Sem conexão. Para entrar pela primeira vez, conecte-se à internet.';
  }

  switch (error.code) {
    case 'invalid_credentials':
      return 'E-mail ou senha incorretos.';
    case 'user_already_exists':
    case 'email_exists':
      return 'Já existe uma conta com este e-mail. Use "Entrar".';
    case 'weak_password':
      return 'Senha fraca. Use pelo menos 6 caracteres.';
    case 'email_address_invalid':
    case 'validation_failed':
      return 'E-mail inválido. Confira e tente de novo.';
    case 'email_not_confirmed':
      return 'Confirme seu e-mail pelo link que enviamos antes de entrar.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Muitas tentativas. Aguarde um pouco e tente de novo.';
    default:
      return 'Não foi possível entrar agora. Tente de novo.';
  }
}
