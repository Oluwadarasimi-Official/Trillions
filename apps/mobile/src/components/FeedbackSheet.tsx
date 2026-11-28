import { useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Sheet } from './Sheet';
import { colors, space, type } from '../theme';

/**
 * Hark-style feedback sheet: "Send feedback", Bug / Other chips, a big text area,
 * an outlined Send button and a Cancel text button. Sending opens a mail draft to
 * the TRILLION support address with the type + text prefilled (no feedback backend).
 */
export function FeedbackSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const [kind, setKind] = useState<'Bug' | 'Other'>('Bug');
  const [text, setText] = useState('');

  const send = () => {
    const body = encodeURIComponent(`Type: ${kind}\n\n${text.trim()}`);
    Linking.openURL(`mailto:trillionapp.official@gmail.com?subject=${encodeURIComponent('TRILLION feedback')}&body=${body}`).catch(() => {
      Alert.alert('Could not open mail', 'Send your feedback to trillionapp.official@gmail.com from your mail app.');
    });
    setText('');
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={onClose} title="Send feedback">
      <Text style={s.sub}>We’re testing early, so there are known bugs and some things won’t work perfectly. Flag anything that breaks or feels off.</Text>
      <View style={s.chips}>
        {(['Bug', 'Other'] as const).map((k) => (
          <Pressable key={k} onPress={() => setKind(k)} style={({ pressed }) => [s.chip, kind === k && s.chipOn, pressed && s.pressed]}>
            <Text style={[s.chipText, kind === k && s.chipTextOn]}>{k}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput
        style={s.input}
        placeholder="What were you doing, and what happened?"
        placeholderTextColor={colors.textFaint}
        value={text}
        onChangeText={setText}
        multiline
        textAlignVertical="top"
        maxLength={2000}
      />
      <Pressable onPress={send} disabled={!text.trim()} style={({ pressed }) => [s.send, !text.trim() && s.sendDisabled, pressed && text.trim() && s.pressed]}>
        <Text style={[s.sendText, !text.trim() && s.sendTextDisabled]}>Send</Text>
      </Pressable>
      <Pressable onPress={onClose} style={({ pressed }) => [s.cancel, pressed && s.pressed]}>
        <Text style={s.cancelText}>Cancel</Text>
      </Pressable>
    </Sheet>
  );
}

const s = StyleSheet.create({
  sub: { ...type.secondary, color: colors.textMuted, marginBottom: space(1.75) },
  chips: { flexDirection: 'row', gap: space(1), marginBottom: space(1.75) },
  chip: { paddingHorizontal: space(2), paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: 'transparent' },
  chipOn: { backgroundColor: 'rgba(17,18,20,0.08)', borderColor: 'transparent' },
  chipText: { ...type.secondary, color: colors.textMuted, fontWeight: '500' },
  chipTextOn: { color: colors.text, fontWeight: '600' },
  input: { ...type.body, color: colors.text, minHeight: 140, borderWidth: 1, borderColor: colors.borderStrong, borderRadius: 16, paddingHorizontal: space(1.5), paddingVertical: space(1.25), marginBottom: space(1.75), backgroundColor: 'rgba(255,255,255,0.9)' },
  send: { height: 52, borderRadius: 999, borderWidth: 1, borderColor: colors.text, alignItems: 'center', justifyContent: 'center' },
  sendDisabled: { borderColor: colors.borderStrong },
  sendText: { ...type.body, color: colors.text, fontWeight: '600' },
  sendTextDisabled: { color: colors.textFaint },
  cancel: { alignItems: 'center', paddingVertical: space(1.75) },
  cancelText: { ...type.body, color: colors.text, fontWeight: '600' },
  pressed: { opacity: 0.65 },
});
