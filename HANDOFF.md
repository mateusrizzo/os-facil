# Handoff: OS Fácil

Este documento passa o projeto para implementação. As decisões já foram discutidas e fechadas com o Mateus. O que falta é construir, na ordem das etapas abaixo.

## 1. O que é o app

**Público:** eletricista autônomo, que trabalha sozinho e atende casas e pequenos comércios.

**Problema:** ele controla os serviços em caderno ou WhatsApp, perde o histórico, esquece de cobrar e não consegue registrar nada quando está sem sinal (subsolo, casa de máquinas, obra).

**Solução:** uma lista de ordens de serviço que funciona offline e sincroniza sozinha quando a internet volta.

**Fluxo de trabalho do eletricista, que o modelo segue:** o cliente chama, ele passa um orçamento, o cliente aprova e marca a data, ele executa (geralmente em poucas horas) e recebe, às vezes depois. "Feito" e "pago" são informações diferentes.

**Requisitos do desafio:**
1. Login com sessão persistida de forma segura.
2. Cadastro (CRUD) com backend.
3. Funciona offline e sincroniza.
4. Estados de carregando, vazio e erro.
5. Testes nas partes críticas.
6. README com: problema e público, como rodar, principais decisões e o que ficou de fora, modelo de dados, cuidados de segurança, e como medir sucesso.
7. Entrega com APK Android (ou TestFlight) e repositório.

## 2. Decisões tomadas

| # | Tema | Decisão |
| --- | --- | --- |
| 1 | Escopo | Uma entidade só: a OS, com os dados do cliente dentro. Busca por texto para reencontrar clientes recorrentes |
| 2 | Offline | Offline first com **Legend-State v3** e o plugin `syncedSupabase`. A UI lê e escreve no estado local; o sync roda por baixo |
| 3 | Persistência local | **MMKV** (`react-native-mmkv` v4), criptografado com AES-256 |
| 4 | Sync | UUID gerado no app, soft delete (`deleted`), `changesSince: 'last-sync'`, `retrySync: true`, sem Realtime. Conflito: o último a chegar ao servidor ganha |
| 5 | Backend | Supabase: tabela `service_orders`, RLS por usuário, trigger de timestamps (já em `supabase/migrations`) |
| 6 | Sessão | Tokens no SecureStore (opção `storage` do supabase-js). Objeto do usuário no MMKV cifrado (opção `userStorage`). Chave do MMKV gerada no primeiro uso e guardada no SecureStore |
| 7 | Camadas | Expo Router com guard de sessão. Legend-State como único estado. Um módulo `serviceOrders` entre as telas e a lib. Sem lib de UI. `zod` para validação, `useState` no formulário |
| 8 | Testes | Jest + React Native Testing Library, focados no que faz o técnico perder dado ou cobrar errado (seção 6) |

**Status da OS:** `quote` (Orçamento), `scheduled` (Agendada), `done` (Concluída), `canceled` (Cancelada). O pagamento é separado: `paid_at` vazio significa não pago. "A receber" = concluída e não paga.

**Fora do escopo** (vai no README como corte consciente): cliente como entidade própria com histórico, tela de detalhe separada (o card abre direto a edição), itens do orçamento, fotos, envio por WhatsApp ou PDF, Realtime, modo escuro, biometria, recuperação de senha, testes de RLS (pgTAP) e E2E (Maestro).

## 3. Estrutura de pastas

```
src/
  app/                      rotas do Expo Router; só montam a tela
    _layout.tsx             providers + guard de sessão (Stack.Protected)
    login.tsx
    (app)/                  área logada
      _layout.tsx
      index.tsx             lista de OS
      orders/new.tsx        nova OS
      orders/[id].tsx       editar OS
  features/
    auth/                   sessão, AuthProvider, tela de login
    service-orders/         store (Legend-State), módulo serviceOrders, schema zod, busca, componentes da OS
    sync/                   status de rede e de sincronização (banner, contagem de pendências)
  lib/
    supabase.ts             cliente com storage e userStorage
    secureKey.ts            chave de criptografia (gerar, ler, validar)
    storage.ts              instâncias MMKV criptografadas e adaptadores
    money.ts, phone.ts, text.ts
  components/               UI genérica: Button, TextField, Chip, ScreenState, Banner
  theme/                    tokens do design system (já existe)
supabase/migrations/        schema do banco (já existe)
```

## 4. O que já está pronto

- Projeto Expo SDK 58 com TypeScript, Expo Router (`src/app`), Jest e ESLint configurados.
- Dependências instaladas, com as versões arriscadas fixadas: `@legendapp/state@3.0.0-beta.48`, `@supabase/supabase-js@2.120.0`, `react-native-mmkv@4.3.2`, `react-native-nitro-modules@0.37.2`, `zod@4`.
- `app.json` com `allowBackup: false`, plugins do Router, SecureStore e splash.
- `eas.json` com o perfil `preview`, que gera APK.
- `supabase/migrations/20261203000000_service_orders.sql`: tabela, RLS, trigger e constraints.
- `src/theme/index.ts`: cores, espaçamentos, raios e tipografia do design system, com teste de contraste.

## 5. Etapas de implementação

Faça uma por vez, com commit ao final. Cada etapa tem os critérios para considerá-la pronta.

### Etapa 0: ambiente
1. `npm install` e `cp .env.example .env`.
2. Criar o projeto no Supabase e aplicar a migration (SQL Editor, ou `npx supabase link` e `npx supabase db push`).
3. Em Authentication, desativar "Confirm email" para facilitar o teste, ou criar o usuário de teste pelo painel.
4. Gerar os tipos do banco: `npx supabase gen types typescript --project-id <id> > src/lib/database.types.ts`.
5. `npx expo run:android` deve abrir a tela provisória.

**Pronto quando:** o app abre no emulador e os tipos estão gerados.

### Etapa 1: armazenamento seguro (`src/lib`)
1. **`secureKey.ts`:** no primeiro uso, gerar 24 bytes aleatórios com `expo-crypto` (`getRandomBytes`) e codificar em base64, o que dá exatamente 32 caracteres, o máximo que o MMKV aceita com AES-256. Guardar no SecureStore com `keychainAccessible: AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY`. Nas próximas aberturas, só ler.
2. **`storage.ts`:** criar a instância MMKV com `createMMKV({ id: 'osfacil-data', encryptionKey, encryptionType: 'AES-256' })`.
3. **Chave que não abre os dados:** gravar um valor fixo de verificação (por exemplo, a chave `key-check` com o valor `ok`) na primeira vez. Ao abrir, se ele não bater, apagar tudo (`clearAll`), descartar a sessão e mandar para o login. As OS voltam do servidor no próximo sync. Isso cobre troca de aparelho, reset do Keystore e reinstalação no iOS, que mantém o Keychain.
4. **Inicialização:** a leitura da chave é assíncrona. Segurar a splash (`expo-splash-screen`) até a chave e o MMKV estarem prontos.

**Pronto quando:** existem testes para "gera na primeira vez", "reutiliza depois" e "chave que não bate limpa tudo", com SecureStore e MMKV mockados.

### Etapa 2: autenticação
1. **`supabase.ts`:** `createClient<Database>(url, key, { auth: { storage, userStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } })`.
   - `storage`: adaptador assíncrono sobre o SecureStore, que guarda só os tokens.
   - `userStorage`: adaptador sobre o MMKV cifrado. Confirmado no código do supabase-js 2.120: com `userStorage` definido, `storage` guarda só os tokens e metadados, e o objeto do usuário vai para `userStorage`. A opção está marcada como `@experimental`, por isso a versão é fixa.
   - Chamar `startAutoRefresh` e `stopAutoRefresh` conforme o `AppState`, como recomenda a doc do Supabase para React Native.
2. **AuthProvider:** sessão via `getSession` mais `onAuthStateChange`. Funciona offline, porque lê do aparelho.
3. **Tela de login** com e-mail, senha e o link "Criar conta", e mensagens de erro em português ("E-mail ou senha incorretos.").
4. **Guard** com `Stack.Protected` no layout raiz: com sessão, o grupo `(app)`; sem sessão, só o `login`.
5. **Logout:** se houver alterações pendentes (`syncState(serviceOrders$).getPendingChanges()`), avisar antes. Depois: `signOut({ scope: 'local' })`, que remove a sessão local mesmo offline, então `clearPersist()` do Legend-State e `clearAll()` do MMKV.
6. Manter `user_metadata` vazio e usar só login por e-mail, para os tokens caberem no SecureStore.

**Pronto quando:** dá para criar conta, entrar, fechar e reabrir o app sem pedir login (inclusive offline) e sair.

### Etapa 3: dados e sync (`src/features/service-orders`)
1. **Schema zod** com os campos da OS e mensagens em português. O tipo sai do schema (`z.infer`).
2. **Utilitários puros, todos testados:**
   - `parseMoneyToCents`: "1.250,50" vira 125050; recusa entradas inválidas.
   - `formatCents`: 125050 vira "R$ 1.250,50".
   - `normalizePhone`: guarda só os dígitos. `formatPhone` faz o caminho inverso para exibir.
   - `normalizeText`: tira acentos e põe em minúsculas, para a busca.
3. **Store:**

   ```ts
   export const serviceOrders$ = observable(
     syncedSupabase({
       supabase,
       collection: 'service_orders',
       actions: ['read', 'create', 'update', 'delete'],
       realtime: false,
       changesSince: 'last-sync',
       fieldCreatedAt: 'created_at',
       fieldUpdatedAt: 'updated_at',
       fieldDeleted: 'deleted',
       generateId: () => Crypto.randomUUID(),
       persist: {
         name: 'service_orders',
         plugin: observablePersistMMKV({ id: 'osfacil-data', encryptionKey, encryptionType: 'AES-256' }),
         retrySync: true,
       },
       retry: { infinite: true, backoff: 'exponential', maxDelay: 30_000 },
     }),
   );
   ```

   Confirme os nomes exatos das opções nos tipos instalados (`node_modules/@legendapp/state/sync-plugins/supabase.d.ts` e `crud.d.ts`). Já verificado: `changesSince`, `fieldUpdatedAt`, `fieldDeleted`, `generateId` e `retrySync` existem, e com `fieldDeleted` definido o `delete` vira um update com `deleted = true` (em `crud.js`), sem DELETE de verdade. O plugin MMKV aceita a configuração do MMKV v4 (com `encryptionKey` e `encryptionType`) e usa `createMMKV`.

   Atenção: o construtor do plugin MMKV cria também uma instância padrão sem criptografia (`obsPersist`), que fica vazia quando passamos uma configuração. Não é um vazamento, mas vale citar no README.
4. **Sync quando a internet volta:** o Legend-State não detecta conexão sozinho. Ouvir o NetInfo e chamar `syncState(serviceOrders$).sync()` quando o aparelho voltar a ficar online e quando o app voltar para o primeiro plano.
5. **Módulo `serviceOrders`**, o único que as telas importam:
   - Escrita: `create`, `update`, `remove` (soft delete via `fieldDeleted`) e `markAsPaid`.
   - Leitura: `useServiceOrders({ filter, query })`, já ordenada, filtrada e buscada; `isPending(id)`, a partir de `getPendingChanges`; e `pendingCount`.
   - Filtros: Todas, Orçamento, Agendadas, Concluídas, **A receber** (concluída e sem `paid_at`) e Canceladas.
   - Busca: nome, telefone (com ou sem máscara) e endereço, sem diferenciar acentos.

**Pronto quando:** testes do schema, dos utilitários, dos filtros e da busca passando, e, no aparelho, uma OS criada em modo avião aparece no Supabase depois que a conexão volta.

### Etapa 4: telas
Siga o design system: `src/theme` tem os tokens, e as regras resumidas estão abaixo.

**Lista (`(app)/index.tsx`):**
- Barra superior com o título "Ordens de serviço" e a ação "Sair".
- Banner de sync com fundo `primarySubtle`. Só aparece quando há algo a dizer: "Sem internet. Você pode continuar registrando OS." ou "2 alterações serão enviadas quando a conexão voltar."
- Campo de busca e chips de filtro com rolagem horizontal.
- Cards: nome do cliente e valor (estilo `subtitle`), endereço em `caption` numa linha, chip de status com ponto colorido, data agendada, selo "Pago" ou "A receber" nas concluídas, e "Não enviada" em `warning` quando a OS está pendente.
- Botão flutuante "Nova OS" e puxar para atualizar.

**Formulário (`orders/new.tsx` e `orders/[id].tsx`):** o mesmo componente para criar e editar.
- Campos na ordem: cliente, telefone (opcional), endereço, serviço, valor e data agendada lado a lado, e status em chips.
- Botão "Salvar OS" fixo embaixo.
- Na edição: título "Editar OS", "Marcar como pago" quando a OS está concluída e não paga, e "Excluir OS" com confirmação.
- Erros abaixo do campo, em `caption` `danger`, dizendo como corrigir.

**Estados de tela:** um componente `ScreenState` para carregando, vazio ("Nenhuma OS ainda" com o botão "Criar primeira OS") e erro ("Algo deu errado" com "Tentar de novo"). Primeiro acesso num aparelho novo e com a lista ainda vazia: mostrar o carregando enquanto o primeiro sync não termina.

**Regras visuais que mais pesam:**
- Uma ação primária por tela.
- Texto de leitura de no mínimo 16px.
- Área de toque de no mínimo 48px.
- Status sempre com texto, nunca só cor.
- Sem sombras, exceto no botão flutuante.
- Cancelada usa `inkMuted`, não `danger`.

**Pronto quando:** dá para fazer o fluxo inteiro (entrar, criar, editar, marcar como pago, excluir, buscar, filtrar), online e em modo avião, e os três estados aparecem nas situações certas.

### Etapa 5: testes que faltam
Completar a tabela da seção 6 e adicionar um teste de componente para o `ScreenState`.

### Etapa 6: README e entrega
1. README com as 6 seções do desafio (seção 1). O material está nas seções 2 e 7 deste documento.
2. Um **roteiro de teste offline** no README: entrar, ativar o modo avião, criar e editar OS, ver o banner e o "Não enviada", desativar o modo avião e conferir no Supabase.
3. APK com `npx eas-cli build --profile preview --platform android`. Link e usuário de teste no topo do README.

## 6. Testes: o que cobrir

| Área | O que o teste garante |
| --- | --- |
| Schema zod | Campos obrigatórios, limites, status válidos |
| `parseMoneyToCents` | "1.250,50" vira 125050, e entradas inválidas são recusadas |
| Busca | "joao" acha "João", e o telefone é encontrado com ou sem máscara |
| Módulo `serviceOrders` | Criar, editar, excluir (soft), marcar como pago e o filtro A receber |
| Chave de criptografia | Gera, reutiliza, e limpa e força login quando não abre o MMKV |
| Estados de tela | Carregando, vazio e erro com "tentar de novo" |
| Paleta | Contraste mínimo (já existe em `src/theme/__tests__`) |

O sync em si não é testado: é responsabilidade do Legend-State. Fica coberto pelo roteiro manual de teste offline.

## 7. Riscos e pontos a validar no aparelho

- [x] A fila offline do Legend-State sobrevive a fechar o app em modo avião, e as alterações sobem quando a conexão volta (validado no emulador: 4 OS criadas offline chegaram ao Supabase poucos segundos depois). Atenção: os envios só começam depois da primeira leitura bem-sucedida da tabela, e o `sync()` não reenvia pendências na hora; quem reenvia é o `retry`, em até 30 segundos.
- [ ] Os tokens cabem no SecureStore do iOS com `userStorage` (limite em torno de 2KB por item).
- [x] O soft delete via `fieldDeleted` envia um update com `deleted = true`, e não um DELETE (confirmado no código da lib). Mesmo assim, confira no Supabase depois de excluir uma OS: a tabela não tem policy de DELETE, então um DELETE falharia.
- [x] O Legend-State lida bem com `scheduled_at` e `paid_at`: as datas ficam sempre como texto ISO no estado, então `stringifyDates` não é necessário.
- [x] Projetos novos do Supabase não liberam à API tabelas criadas por SQL. Sem a migration de `GRANT` (`20261208000000_service_orders_grants.sql`), o app recebe "permission denied for table service_orders".

**Limitações conhecidas, para o README:**
- **Conflito:** o último a chegar ao servidor ganha, porque `updated_at` vem do `now()` do banco. Uma edição offline antiga, sincronizada depois, sobrescreve uma mais nova feita em outro aparelho. Com um técnico e um celular, isso é raro.
- **Legend-State v3 ainda é beta**, por isso a versão é fixa.
- **A criptografia** protege dados parados (cópia de arquivo, backup). Não protege um aparelho com root ou malware.
- **Se a chave sumir,** perdem-se só as alterações ainda não enviadas.

## 8. Métricas de sucesso (para o README)

- **North star:** OS concluídas registradas por técnico ativo por semana.
- **Ativação:** % de novos usuários que criam a primeira OS em 24 horas.
- **Retenção:** técnicos ativos na semana, D7 e D30.
- **Confiabilidade do offline:** % de OS criadas offline, taxa de sucesso do sync, tempo médio de pendência.
- **Valor para o técnico:** valor "a receber" que foi marcado como pago (cobranças que não foram esquecidas).
- **Para a Gisul:** técnicos com histórico de serviços concluídos são profissionais com reputação comprovada para receber pedidos pela plataforma.
