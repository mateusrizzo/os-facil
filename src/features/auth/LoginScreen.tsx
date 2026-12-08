import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { TextField } from '../../components/TextField';
import { supabase } from '../../lib/supabase';
import { colors, spacing, typography } from '../../theme';
import { authErrorMessage, credentialsSchema } from './authErrors';

type Mode = 'signIn' | 'signUp';
type FieldErrors = { email?: string; password?: string };

export function LoginScreen() {
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isSignUp = mode === 'signUp';

  async function handleSubmit() {
    setFormError(null);
    setInfo(null);

    const parsed = credentialsSchema.safeParse({ email: email.trim(), password });
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      setFieldErrors({ email: errors.email?.[0], password: errors.password?.[0] });
      return;
    }
    setFieldErrors({});

    setSubmitting(true);
    // Sem user_metadata de propósito: mantém os tokens pequenos para o SecureStore.
    const { data, error } = isSignUp
      ? await supabase.auth.signUp(parsed.data)
      : await supabase.auth.signInWithPassword(parsed.data);
    setSubmitting(false);

    if (error) {
      setFormError(authErrorMessage(error));
      return;
    }
    // Com sessão, o guard do layout raiz leva para a lista. Sem sessão, o
    // projeto exige confirmação de e-mail.
    if (data.session === null) {
      setInfo('Conta criada. Confirme pelo link enviado para o seu e-mail e depois entre.');
      setMode('signIn');
    }
  }

  function toggleMode() {
    setMode(isSignUp ? 'signIn' : 'signUp');
    setFieldErrors({});
    setFormError(null);
    setInfo(null);
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={typography.titleLg} accessibilityRole="header">
              OS Fácil
            </Text>
            <Text style={typography.body}>
              {isSignUp ? 'Crie sua conta para registrar suas OS.' : 'Entre para ver suas OS.'}
            </Text>
          </View>

          <TextField
            label="E-mail"
            value={email}
            onChangeText={setEmail}
            error={fieldErrors.email}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="next"
          />
          <TextField
            label="Senha"
            value={password}
            onChangeText={setPassword}
            error={fieldErrors.password}
            secureTextEntry
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
            textContentType={isSignUp ? 'newPassword' : 'password'}
            returnKeyType="go"
            onSubmitEditing={handleSubmit}
          />

          {formError ? (
            <Text style={[typography.body, styles.formError]} accessibilityRole="alert">
              {formError}
            </Text>
          ) : null}
          {info ? (
            <Text style={typography.body} accessibilityRole="alert">
              {info}
            </Text>
          ) : null}

          <Button
            label={isSignUp ? 'Criar conta' : 'Entrar'}
            onPress={handleSubmit}
            loading={submitting}
          />
          <Button
            variant="text"
            label={isSignUp ? 'Já tenho conta' : 'Criar conta'}
            onPress={toggleMode}
            disabled={submitting}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.lg,
  },
  header: { gap: spacing.sm, marginBottom: spacing.sm },
  formError: { color: colors.danger },
});
