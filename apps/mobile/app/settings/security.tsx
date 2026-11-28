import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlassBackdrop } from '../../src/components/Glass';
import { BackHeader } from '../../src/components/TopBar';
import { Row, Section } from '../../src/components/SettingsUI';
import { supabase } from '../../src/lib/supabase';
import { userInfo, useSession } from '../../src/lib/session';
import { colors, space, type } from '../../src/theme';

/**
 * Security — Hark pattern: intro line, then a card with two-factor auth and
 * sessions rows. Two-factor auth does not exist in TRILLION yet, so the row says
 * Off honestly and explains that instead of pretending to toggle it. Password
 * change stays below for email sign-ins (Google sign-ins have no password here).
 */
export default function Security() {
  const { session } = useSession();
  const u = userInfo(session?.user);
  const isEmailUser = u.providers.includes('email');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);

  const save = async () => {
    if (pw.length < 8) return setMsg({ text: 'Use at least 8 characters.' });
    if (pw !== pw2) return setMsg({ text: 'Passwords don’t match.' });
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) return setMsg({ text: error.message });
    setPw('');
    setPw2('');
    setMsg({ text: 'Password updated.', ok: true });
  };

  return (
    <GlassBackdrop>

    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <BackHeader title="Security" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
          <Text style={s.intro}>Manage two-factor authentication and the devices signed in to your TRILLION account.</Text>
          <Section>
            <Row
              label="Two-factor authentication"
              value="Off"
              onPress={() => Alert.alert('Two-factor authentication', 'Two-factor authentication isn’t available in TRILLION yet.')}
            />
            <Row
              label="Sessions"
              value="1 active"
              onPress={() => Alert.alert('Sessions', 'This device is the only active session.')}
              last
            />
          </Section>

          {isEmailUser && (
            <>
              <Text style={s.h}>Change password</Text>
              <TextInput style={s.input} placeholder="New password" placeholderTextColor={colors.textFaint} secureTextEntry value={pw} onChangeText={setPw} autoComplete="new-password" />
              <TextInput style={s.input} placeholder="Confirm new password" placeholderTextColor={colors.textFaint} secureTextEntry value={pw2} onChangeText={setPw2} autoComplete="new-password" />
              {msg && <Text style={[s.msg, msg.ok && { color: colors.accentDark }]}>{msg.text}</Text>}
              <Pressable onPress={save} disabled={busy} style={({ pressed }) => [s.primary, (busy || pressed) && { opacity: 0.6 }]}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryText}>Update password</Text>}
              </Pressable>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </GlassBackdrop>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  body: { padding: space(2), gap: space(1.25) },
  intro: { ...type.secondary, color: colors.textMuted, marginHorizontal: space(0.5) },
  h: { ...type.title, color: colors.text, marginTop: space(1.5), marginBottom: space(0.5) },
  input: { ...type.body, height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: space(1.5), color: colors.text, backgroundColor: 'rgba(255,255,255,0.9)' },
  msg: { ...type.caption, color: colors.danger },
  primary: { height: 46, borderRadius: 999, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', marginTop: space(0.5) },
  primaryText: { ...type.secondary, color: '#fff', fontWeight: '600' },
});
