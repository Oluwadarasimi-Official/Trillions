import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GlassBackdrop } from '../../src/components/Glass';
import { Avatar } from '../../src/components/Avatar';
import { BackHeader } from '../../src/components/TopBar';
import { userInfo, useSession } from '../../src/lib/session';
import { supabase } from '../../src/lib/supabase';
import { colors, space, type } from '../../src/theme';

/**
 * Profile — Hark-style grouped label/value cards (grey label left, bold value right).
 * Only fields TRILLION actually stores are shown: name, email, sign-in method,
 * member since. Nickname / birthday / phone / home / work / interests / pets are
 * not part of TRILLION's profile, so they are not invented here.
 */
export default function Profile() {
  const { session } = useSession();
  const u = userInfo(session?.user);
  const [name, setName] = useState(u.name);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok?: boolean } | null>(null);
  useEffect(() => setName(u.name), [u.name]);

  const since = session?.user?.created_at ? new Date(session.user.created_at).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : '—';
  const dirty = name.trim() !== u.name && name.trim().length > 0;

  const save = async () => {
    setBusy(true);
    setMsg(null);
    const { error } = await supabase.auth.updateUser({ data: { display_name: name.trim(), full_name: name.trim() } });
    setBusy(false);
    setMsg(error ? { text: error.message } : { text: 'Saved.', ok: true });
  };

  return (
    <GlassBackdrop>

    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <BackHeader title="Profile" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
          <View style={s.top}>
            <Avatar photo={u.photo} initial={u.initial} size={84} />
            <Text style={s.name}>{u.name || 'Your account'}</Text>
            <Text style={s.email}>{u.email}</Text>
          </View>

          <Text style={s.label}>Display name</Text>
          <TextInput style={s.input} value={name} onChangeText={setName} placeholder="Your name" placeholderTextColor={colors.textFaint} maxLength={60} />
          {msg && <Text style={[s.msg, msg.ok && { color: colors.accentDark }]}>{msg.text}</Text>}
          <Pressable onPress={save} disabled={!dirty || busy} style={({ pressed }) => [s.primary, (!dirty || busy || pressed) && s.dim]}>
            {busy ? <ActivityIndicator color="#fff" /> : <Text style={s.primaryText}>Save</Text>}
          </Pressable>

          <View style={s.group}>
            <Field label="Email" value={u.email} />
            <Field label="Sign-in method" value={u.providers.map((p) => p[0].toUpperCase() + p.slice(1)).join(', ')} />
            <Field label="Member since" value={since} last />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
    </GlassBackdrop>
  );
}

function Field({ label, value, last }: { label: string; value: string; last?: boolean }) {
  return (
    <View style={[s.field, !last && s.divider]}>
      <Text style={s.fieldLabel}>{label}</Text>
      <Text style={s.fieldValue} numberOfLines={2}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  body: { padding: space(2), paddingBottom: space(5) },
  top: { alignItems: 'center', paddingVertical: space(2), gap: 4 },
  name: { ...type.title, fontSize: 19, color: colors.text, marginTop: space(1) },
  email: { ...type.caption, color: colors.textMuted },
  label: { ...type.caption, color: colors.textMuted, marginTop: space(2), marginBottom: 6 },
  input: { ...type.body, height: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 16, paddingHorizontal: space(1.5), color: colors.text, backgroundColor: 'rgba(255,255,255,0.9)' },
  msg: { ...type.caption, color: colors.danger, marginTop: space(1) },
  primary: { height: 46, borderRadius: 999, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center', marginTop: space(1.5) },
  primaryText: { ...type.secondary, color: '#fff', fontWeight: '600' },
  dim: { opacity: 0.5 },
  group: { marginTop: space(2.5), borderRadius: 26, backgroundColor: colors.card, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: colors.glassLine, overflow: 'hidden' },
  field: { flexDirection: 'row', alignItems: 'center', gap: space(2), minHeight: 58, paddingHorizontal: space(2), paddingVertical: space(1.25) },
  divider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(17,18,20,0.09)' },
  fieldLabel: { ...type.secondary, color: colors.textMuted },
  fieldValue: { flex: 1, ...type.secondary, color: colors.text, fontWeight: '600', textAlign: 'right' },
});
