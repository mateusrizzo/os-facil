# OS Fácil

App React Native (Expo) para eletricistas autônomos registrarem ordens de serviço (OS) em campo, mesmo sem internet. É a entrega de um desafio técnico de Mobile Engineer: prazo curto (6 a 8 horas de trabalho) e uma entrevista em que o Mateus vai explicar e alterar o código ao vivo.

**Comece lendo o `HANDOFF.md`.** Ele tem o plano de implementação em etapas, as decisões já tomadas e o que ainda precisa ser validado.

## Como trabalhar neste projeto

- **O Mateus precisa entender cada linha.** Prefira código simples e explícito a abstrações espertas. Nada de camadas genéricas "para o futuro". Ao terminar cada etapa, explique em poucas linhas o que foi feito e por quê.
- **As decisões de arquitetura já estão tomadas** (seção 2 do HANDOFF). Não troque lib, estratégia de sync ou modelo de dados sem perguntar antes.
- **Uma etapa do HANDOFF por vez**, com commit ao final de cada uma. Commits pequenos e com mensagem descritiva, em português.
- **Rode antes de dar uma etapa por concluída:** `npm run typecheck`, `npm run lint` e `npm test`.
- **Dependências:** use `npx expo install <pacote>` para módulos do ecossistema Expo, para pegar a versão compatível com o SDK. `@legendapp/state`, `@supabase/supabase-js`, `react-native-mmkv` e `react-native-nitro-modules` estão **fixados em versão exata** de propósito: não atualize sem pedir.
- **Documentação do Expo muda rápido:** na dúvida, consulte https://docs.expo.dev/llms.txt em vez de confiar na memória.
- **O app precisa de development build** (`npx expo run:android` ou `run:ios`). Não roda no Expo Go por causa do MMKV.

## Convenções

- TypeScript estrito. Pastas organizadas por funcionalidade (ver HANDOFF, seção 3).
- **Estilos só a partir de `src/theme`.** Nenhuma cor, tamanho ou espaçamento solto nos componentes.
- **Textos da interface, README e commits em português.** Sem travessões (o caractere "—"): use vírgula ou ponto.
- Dinheiro sempre em centavos (inteiro). Telefone salvo só com dígitos.
- Toda área tocável com no mínimo 48px. Todo elemento tocável com `accessibilityRole` e `accessibilityLabel`.
- Segredos: só a publishable/anon key vai no app (via `.env`). Nunca a `service_role`. Nunca commitar `.env`.

## Comandos

```bash
npm install
cp .env.example .env            # preencher com os dados do Supabase
npx expo run:android            # development build no emulador ou aparelho
npm test                        # Jest
npm run typecheck               # tsc --noEmit
npm run lint                    # ESLint
npx eas-cli build --profile preview --platform android   # APK de entrega
```

## Referências

- Decisões de arquitetura: https://claude.ai/artifact/6uW6FxYGL5fRRuDxGKvhmT
- Design system (cores, tipografia, componentes): https://claude.ai/artifact/RhLJAYykS6SUqxGSBYbMMY
- Telas de referência: https://claude.ai/artifact/9U7FoD7FdGFwgJ34ev3c1a

Esses links são do Claude (claude.ai) e podem não abrir aqui. Tudo o que importa deles está resumido no HANDOFF.md.
