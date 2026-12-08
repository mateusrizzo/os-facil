# OS Fácil

App Android (React Native com Expo) para eletricistas autônomos registrarem ordens de serviço em campo, **mesmo sem internet**. Tudo é salvo no aparelho na hora e sincronizado com o Supabase quando a conexão volta.

| | |
| --- | --- |
| **APK** | https://expo.dev/artifacts/eas/Mz0-ogc9vEu9WZSNRCDStzmoHufxL1cAj4svNO67V8w.apk |
| **Usuário de teste** | E-mail: `teste@teste.com.br` · Senha: `teste1` (ou crie uma conta pelo próprio app) |
| **Roteiro de teste offline** | [seção abaixo](#roteiro-de-teste-offline) |

---

## 1. Problema e público

**Público:** o eletricista que trabalha sozinho e atende casas e pequenos comércios.

**Problema:** ele controla os serviços em caderno ou no WhatsApp. Perde o histórico, esquece de cobrar o que já fez e não consegue registrar nada quando está sem sinal, o que é comum em subsolo, casa de máquinas e obra.

**Solução:** uma lista de ordens de serviço (OS) que funciona offline e sincroniza sozinha. O modelo segue o fluxo real do trabalho: o cliente chama, ele passa um orçamento, o cliente aprova e marca a data, ele executa e recebe, às vezes depois. Por isso **"concluída" e "paga" são informações separadas**, e o filtro **A receber** mostra exatamente o que já foi feito e ainda não foi pago.

**Funcionalidades:**

- Login com sessão salva no aparelho, inclusive para abrir offline.
- Lista de OS com busca por nome, telefone ou endereço e filtros por status e **A receber**.
- Criar, editar, marcar como pago e excluir OS, tudo funcionando sem internet.
- Banner de sincronização e selo "Não enviada" nas OS que ainda não chegaram ao servidor.
- **Resumo** da semana ou do mês: quanto entrou (com a variação em relação ao período anterior), quanto falta receber, quantas OS foram concluídas, quantas agendadas ainda faltam e um gráfico do recebido por dia ou por mês. É calculado a partir das OS do aparelho, então também funciona offline. O link "N OS sem pagamento" abre a lista já no filtro **A receber**.

## 2. Como rodar

### Pré-requisitos

- Node 20 ou mais novo.
- Uma conta no [Supabase](https://supabase.com) e outra no [Expo](https://expo.dev).
- Emulador Android ou aparelho com depuração USB.

### Backend (Supabase)

1. Crie um projeto no Supabase.
2. No **SQL Editor**, rode os arquivos de `supabase/migrations/`, na ordem do nome:
   - `20261203000000_service_orders.sql`: tabela, RLS, trigger de datas e constraints.
   - `20261208000000_service_orders_grants.sql`: libera a tabela para o usuário logado. **Sem ela, projetos novos do Supabase respondem "permission denied for table service_orders".**
   - `20261209000000_service_orders_completed_at.sql`: coluna `completed_at`, usada pelo Resumo. **Sem ela, o servidor recusa as OS enviadas pelo app.**
3. Em **Authentication → Sign In / Providers → Email**, desligue **Confirm email**. Com a confirmação ligada, o link do e-mail leva para `localhost` e parece que o cadastro quebrou.

### App

```bash
npm install
cp .env.example .env
```

Preencha o `.env` com a URL do projeto e a **publishable key** (Project Settings → API Keys). Nunca coloque a `service_role` ou a `secret` no app.

O app usa módulos nativos (MMKV), então **não roda no Expo Go**. É preciso um development build, de um destes jeitos:

```bash
# Compilando na máquina (precisa de Android SDK e uns 15 GB livres)
npx expo run:android
```

```bash
# Ou compilando na nuvem do EAS e instalando o APK de desenvolvimento
npx eas-cli build --profile development --platform android
npx expo start --dev-client
```

### Testes e verificações

```bash
npm test            # Jest: 100 testes
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint
```

### APK de entrega

As variáveis do Supabase ficam no ambiente `preview` do projeto no EAS, porque o `.env` não vai para o build na nuvem:

```bash
npx eas-cli env:create --environment preview --name EXPO_PUBLIC_SUPABASE_URL --value "https://SEU-PROJETO.supabase.co" --visibility plaintext
npx eas-cli env:create --environment preview --name EXPO_PUBLIC_SUPABASE_KEY --value "sua-publishable-key" --visibility plaintext
npx eas-cli build --profile preview --platform android
```

## 3. Principais decisões e o que ficou de fora

| Tema | Decisão | Por quê |
| --- | --- | --- |
| Escopo | Uma entidade só: a OS, com os dados do cliente dentro. Busca por nome, telefone ou endereço para reencontrar clientes recorrentes | Cobre o fluxo inteiro com o menor modelo possível. Cliente como entidade própria é a próxima evolução natural |
| Offline | **Offline first** com Legend-State v3 e o plugin `syncedSupabase` | A tela lê e escreve só no estado local, então nunca espera a rede. O sync roda por baixo, com fila persistida e novas tentativas |
| Persistência local | MMKV v4 criptografado com AES-256 | Rápido, síncrono e com criptografia nativa |
| Sync | UUID gerado no app, soft delete (`deleted`), busca só do que mudou desde o último sync (`updated_at`), sem Realtime | UUID no app permite criar offline sem conflito de id. Soft delete faz a exclusão chegar aos outros aparelhos. Sem Realtime porque um técnico com um celular não precisa |
| Quando sincroniza | Ao abrir o app, quando a internet volta (NetInfo), quando o app volta para a frente e no puxar para atualizar | O Legend-State não detecta a conexão sozinho |
| Sessão | Tokens no SecureStore (Keychain ou Keystore). Objeto do usuário no MMKV cifrado | O SecureStore do iOS tem limite de cerca de 2 KB por item. Separar deixa os tokens pequenos |
| Camadas | Expo Router com guard de sessão (`Stack.Protected`). Um módulo `serviceOrders` entre as telas e a lib | As telas não conhecem o Legend-State nem o Supabase, o que facilita trocar ou testar |
| UI | Sem biblioteca de componentes. Tokens de design em `src/theme` | Menos dependências e controle total de acessibilidade: toque mínimo de 48px, texto de 16px, status sempre com texto |
| Validação | `zod` com os mesmos limites das constraints do banco e mensagens que dizem como corrigir | O erro aparece no campo, antes de virar uma alteração que o servidor recusaria |

**Ficou de fora, de propósito:**

- Cliente como entidade própria, com histórico de serviços.
- Tela de detalhe separada: o card abre direto a edição.
- Itens do orçamento, fotos, envio por WhatsApp ou PDF.
- Realtime, modo escuro, biometria e recuperação de senha.
- Testes de RLS (pgTAP) e testes ponta a ponta (Maestro).

**Limitações conhecidas:**

- **Conflito:** o último a chegar ao servidor ganha, porque `updated_at` vem do `now()` do banco. Uma edição offline antiga, sincronizada depois, sobrescreve uma mais nova feita em outro aparelho. Com um técnico e um celular, isso é raro.
- **Tempo de envio:** quando a conexão volta, o reenvio das alterações pendentes depende das novas tentativas do Legend-State e leva até uns 30 segundos. Nos testes no emulador levou entre 6 e 10 segundos.
- **Legend-State v3 ainda é beta.** Por isso a versão está fixada, assim como a do `supabase-js` (a opção `userStorage` é experimental) e a do MMKV.
- **Selo "Não enviada":** a lista de pendências do Legend-State não é observável, e ele registra a pendência no tick seguinte à escrita. O app relê as pendências com um `setTimeout(0)` depois de cada escrita. Se uma versão nova da lib mudar esse momento, o selo pode deixar de aparecer, por isso a versão está fixada.
- **Edição gravada inteira:** nesta versão do Legend-State, quando uma escrita muda dois ou mais campos da mesma OS, o envio funciona, mas só um dos campos sai da lista de pendências e os outros ficam como "Não enviada" para sempre. Por isso o módulo `serviceOrders` grava a edição com um único `set` da OS inteira, que vira uma mudança só. Há um teste que garante isso.
- **Erro de envio:** com o aparelho online, se o servidor recusar uma alteração, o banner avisa "Não foi possível enviar" e o app continua tentando. O aviso some quando a pendência é enviada.
- **Arquivo vazio sem criptografia:** o plugin MMKV do Legend-State cria uma instância padrão (`obsPersist`) sem criptografia. Ela fica vazia, porque o app passa a própria configuração cifrada, mas existe no aparelho.

## 4. Modelo de dados

Uma tabela, `public.service_orders` (veja `supabase/migrations/`):

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | `uuid` | Chave primária, **gerada no app** para permitir criar offline |
| `user_id` | `uuid` | Dono da OS. Padrão `auth.uid()`, referência a `auth.users` |
| `client_name` | `text` | Obrigatório, 1 a 120 caracteres |
| `client_phone` | `text` | Opcional, **só dígitos**, 10 ou 11 (com DDD) |
| `address` | `text` | Obrigatório, 1 a 255 caracteres |
| `description` | `text` | O serviço, até 2000 caracteres |
| `status` | `text` | `quote` (Orçamento), `scheduled` (Agendada), `done` (Concluída), `canceled` (Cancelada) |
| `scheduled_at` | `timestamptz` | Data e hora agendadas, opcional |
| `paid_at` | `timestamptz` | Vazio significa não pago. **A receber** = `done` e `paid_at` vazio. Só OS concluída fica paga: se o status sair de `done`, o app apaga o `paid_at` ao salvar |
| `completed_at` | `timestamptz` | Quando a OS foi concluída, usada pelo Resumo (o `updated_at` não serve, porque muda a cada edição). Quem preenche é o módulo `serviceOrders`, nunca o formulário: vira a hora atual quando a OS é criada ou editada para `done`, volta a vazio quando sai de `done` e não muda enquanto ela continua `done`. As OS que já estavam concluídas antes da coluna existir receberam o `updated_at` como aproximação, na própria migration |
| `total_cents` | `integer` | Valor em **centavos**, para não ter erro de arredondamento |
| `created_at` / `updated_at` | `timestamptz` | Preenchidos pelo banco. Um trigger atualiza `updated_at` a cada mudança, e é por ele que o sync busca só o que mudou |
| `deleted` | `boolean` | Soft delete. Excluir no app vira `deleted = true` |

No aparelho, as OS ficam num objeto `{ [id]: OS }` do Legend-State, salvo no MMKV cifrado. Enquanto uma OS nova não tem `created_at`, o Legend-State sabe que ela ainda precisa ser inserida no servidor.

## 5. Cuidados de segurança

- **Dados de cada usuário isolados no banco:** RLS com policies de select, insert e update que só permitem `user_id = auth.uid()`. Não há policy nem `GRANT` de DELETE: excluir é sempre soft delete. O `anon` não tem acesso à tabela.
- **Só a chave pública no app:** a publishable key, via `.env` (que não vai para o Git). Quem protege os dados é o RLS. A `service_role` nunca entra no app.
- **Sessão:** access e refresh token no SecureStore, com `AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY` (não vai para backup nem para outro aparelho). O cadastro não usa `user_metadata`, para os tokens continuarem pequenos.
- **Dados locais criptografados:** o MMKV usa AES-256 com uma chave de 32 caracteres gerada no primeiro uso (`expo-crypto`) e guardada no SecureStore.
- **Chave que não abre os dados:** um valor fixo de verificação é gravado no primeiro uso. Se ao abrir ele não bater (troca de aparelho, reset do Keystore, reinstalação no iOS), o app apaga os dados locais, descarta a sessão e volta ao login. As OS voltam do servidor no próximo sync. Perdem-se só as alterações ainda não enviadas.
- **Logout:** remove a sessão do aparelho mesmo offline e apaga os dados locais. Se houver alterações não enviadas, o app avisa antes.
- **Backup do Android desligado** (`allowBackup: false`), para os dados locais não irem para a nuvem do Google.
- **Limite:** a criptografia protege dados parados (cópia de arquivo, backup). Não protege um aparelho com root ou malware.

## 6. Como medir sucesso

- **North star:** OS concluídas registradas por técnico ativo por semana.
- **Ativação:** % de novos usuários que criam a primeira OS em até 24 horas.
- **Retenção:** técnicos ativos na semana, D7 e D30.
- **Confiabilidade do offline:** % de OS criadas offline, taxa de sucesso do sync e tempo médio que uma alteração fica pendente.
- **Valor para o técnico:** valor "a receber" que depois foi marcado como pago, ou seja, cobranças que não foram esquecidas. A tela de **Resumo** é onde o próprio técnico vê esse "a receber" que antes esquecia, com um toque para a lista das OS sem pagamento. Abrir o Resumo e, em seguida, marcar OS como pagas é um bom sinal de que ele está cobrando o que antes ficava para trás.
- **Para a Gisul:** técnicos com histórico de serviços concluídos são profissionais com reputação comprovada para receber pedidos.

---

## Roteiro de teste offline

1. Entre com o usuário de teste (ou crie uma conta). O primeiro login precisa de internet.
2. Crie uma OS com internet e veja o aviso "Enviando 1 alteração..." sumir em poucos segundos.
3. **Ative o modo avião.** Aparece o banner "Sem internet. Você pode continuar registrando OS."
4. Crie uma OS nova e edite outra (por exemplo, mude o status para Concluída). As duas mostram **"Não enviada"**, e o banner diz quantas alterações serão enviadas.
5. Feche o app pelo multitarefa e abra de novo, ainda em modo avião. Você continua logado, e as OS e o "Não enviada" continuam lá.
6. **Desative o modo avião.** Em alguns segundos (até uns 30) o banner some e o "Não enviada" desaparece.
7. No Supabase, em **Table Editor → service_orders**, confira as alterações. Exclua uma OS no app e veja que a linha continua lá, com `deleted = true`.

## Estrutura

```
src/
  app/                 rotas do Expo Router (só montam as telas)
  features/
    auth/              sessão, login, logout
    service-orders/    store, módulo serviceOrders, schema, filtros, telas e componentes da OS
    sync/              status de rede, disparo do sync e banner
  lib/                 Supabase, chave de criptografia, MMKV, dinheiro, telefone, texto, data
  components/          Button, TextField, Chip, Banner, ScreenState, DateTimeField
  theme/               tokens do design system
supabase/migrations/   schema do banco
```
