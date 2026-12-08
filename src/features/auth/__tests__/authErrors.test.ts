import { authErrorMessage, credentialsSchema } from '../authErrors';

describe('credentialsSchema', () => {
  it('aceita e-mail válido e senha com 6 caracteres', () => {
    expect(credentialsSchema.safeParse({ email: 'ana@exemplo.com', password: '123456' }).success).toBe(
      true,
    );
  });

  it('recusa e-mail inválido e senha curta com mensagens em português', () => {
    const result = credentialsSchema.safeParse({ email: 'ana', password: '123' });

    expect(result.success).toBe(false);
    const errors = result.error?.flatten().fieldErrors;
    expect(errors?.email?.[0]).toMatch(/e-mail válido/);
    expect(errors?.password?.[0]).toMatch(/6 caracteres/);
  });
});

describe('authErrorMessage', () => {
  it.each([
    ['invalid_credentials', 'E-mail ou senha incorretos.'],
    ['user_already_exists', 'Já existe uma conta com este e-mail. Use "Entrar".'],
    ['weak_password', 'Senha fraca. Use pelo menos 6 caracteres.'],
    ['algo_novo', 'Não foi possível entrar agora. Tente de novo.'],
  ])('traduz %s', (code, message) => {
    expect(authErrorMessage({ code })).toBe(message);
  });

  it('explica que o primeiro login precisa de internet', () => {
    expect(authErrorMessage({ name: 'AuthRetryableFetchError', status: 0 })).toMatch(
      /Sem conexão/,
    );
  });
});
