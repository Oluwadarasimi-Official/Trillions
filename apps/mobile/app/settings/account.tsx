import { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { GlassBackdrop } from '../../src/components/Glass';
import { BackHeader } from '../../src/components/TopBar';
import { colors, radius, space, type } from '../../src/theme';

const MARKETING_KEY = 'trillion.marketingEmails';

/**
 * Account Management — Hark pattern: marketing-emails toggle, export-your-data
 * (Request), delete-your-account (Delete). Export and delete have no server
 * support yet, so they say so honestly instead of pretending to run.
 */
export default function AccountManagement() {
  const [marketing, setMarketing] = useState(true);

  useEffect(() => {
    AsyncStorage.getItem(MARKETING_KEY)
      .then((v) => {
        if (v !== null) setMarketing(v === '1');
      })
      .catch(() => {});
  }, []);

  const toggleMarketing = (v: boolean) => {
    setMarketing(v);
    AsyncStorage.setItem(MARKETING_KEY, v ? '1' : '0').catch(() => {});
  };

  return (
    <GlassBackdrop>
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <BackHeader title="Account Management" />
        <ScrollView contentContainerStyle={s.body}>
          <View style={s.card}>
            <Ionicons name="mail-outline" size={20} color={colors.textMuted} style={s.icon} />
            <View style={s.flex}>
              <Text style={s.title}>Marketing emails</Text>
              <Text style={s.sub}>Receive news, feature updates, and offers from TRILLION.</Text>
            </View>
            <Switch
              value={marketing}
              onValueChange={toggleMarketing}
              trackColor={{ true: colors.ink, false: 'rgba(17,18,20,0.15)' }}
              thumbColor="#fff"
              accessibilityLabel="Marketing emails"
            />
          </View>

          <View style={s.card}>
            <Ionicons name="download-outline" size={20} color={colors.textMuted} style={s.icon} />
            <View style={s.flex}>
              <Text style={s.title}>Export your data</Text>
              <Text style={s.sub}>Get a copy of your TRILLION data, sent to your email.</Text>
            </View>
            <PressablePill
              label="Request"
              onPress={() => Alert.alert('Export your data', 'Data export isn’t available yet. Ask in feedback and we’ll prioritise it.')}
            />
          </View>

          <View style={s.card}>
            <Ionicons name="trash-outline" size={20} color={colors.textMuted} style={s.icon} />
            <View style={s.flex}>
              <Text style={s.title}>Delete your account</Text>
              <Text style={s.sub}>Permanently delete your account and all of your data.</Text>
            </View>
            <PressablePill
              label="Delete"
              onPress={() =>
                Alert.alert(
                  'Delete your account',
                  'Account deletion isn’t self-serve yet. Email trillionapp.official@gmail.com from your account email and we’ll delete it.',
                )
              }
            />
          </View>
        </ScrollView>
      </SafeAreaView>
    </GlassBackdrop>
  );
}

function PressablePill({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [s.pill, pressed && s.pressed]}>
      <Text style={s.pillText}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  body: { padding: space(2), paddingBottom: space(5), gap: space(1.5) },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    borderRadius: radius.card,
    backgroundColor: colors.card,
    borderWidth: StyleSheet.hairlineWidth * 2,
    borderColor: colors.glassLine,
    padding: space(2),
  },
  icon: { width: 22 },
  flex: { flex: 1 },
  title: { ...type.secondary, fontWeight: '600', color: colors.text },
  sub: { ...type.caption, color: colors.textMuted, marginTop: 2 },
  pill: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 999,
    paddingHorizontal: space(2),
    paddingVertical: 9,
  },
  pillText: { ...type.secondary, fontWeight: '600', color: colors.text },
  pressed: { opacity: 0.6 },
});
