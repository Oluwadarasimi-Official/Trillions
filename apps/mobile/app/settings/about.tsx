import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { GlassBackdrop } from '../../src/components/Glass';
import Constants from 'expo-constants';
import { BackHeader } from '../../src/components/TopBar';
import { Row, Section } from '../../src/components/SettingsUI';
import { API } from '../../src/lib/api';
import { colors, space, type } from '../../src/theme';

/**
 * About — Hark pattern: Terms / Privacy rows with external-link icons, Contact
 * Support with the real support address, and the app version in a grey pill row.
 */
export default function About() {
  const version = Constants.expoConfig?.version ?? '—';
  const open = (url: string) => Linking.openURL(url).catch(() => {});
  return (
    <GlassBackdrop>
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <BackHeader title="About" />
      <ScrollView contentContainerStyle={s.body}>
        <Section>
          <Row icon="document-text-outline" label="Terms of Service" onPress={() => open(`${API}/terms`)} right={<ExtIcon />} />
          <Row icon="reader-outline" label="Privacy Policy" onPress={() => open(`${API}/privacy`)} right={<ExtIcon />} />
          <Row
            icon="chatbox-outline"
            label="Contact Support"
            value="trillionapp.official@gmail.com"
            onPress={() => open('mailto:trillionapp.official@gmail.com?subject=TRILLION%20support')}
            last
          />
        </Section>
        <View style={s.versionPill}>
          <Text style={s.versionLabel}>Version</Text>
          <Text style={s.versionValue}>{version}</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
    </GlassBackdrop>
  );
}

function ExtIcon() {
  return <Ionicons name="open-outline" size={17} color={colors.text} />;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  body: { padding: space(2) },
  versionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: space(1.5),
    paddingHorizontal: space(2),
    height: 56,
    borderRadius: 26,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  versionLabel: { ...type.secondary, color: colors.textMuted },
  versionValue: { ...type.secondary, color: colors.textMuted, fontWeight: '600' },
});
