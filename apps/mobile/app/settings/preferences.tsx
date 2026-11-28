import { Alert, ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { GlassBackdrop } from '../../src/components/Glass';
import { BackHeader } from '../../src/components/TopBar';
import { Row, Section } from '../../src/components/SettingsUI';
import { space } from '../../src/theme';

/**
 * System Preferences — Hark pattern: Theme row + Account Management row.
 * TRILLION is light-only for now, so Theme says Light and explains that on tap.
 * The model stays fixed to 'auto' (see prefs.ts) — no model list is shown here.
 */
export default function Preferences() {
  return (
    <GlassBackdrop>

    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <BackHeader title="System Preferences" />
      <ScrollView contentContainerStyle={s.body}>
        <Section>
          <Row
            icon="brush-outline"
            label="Theme"
            value="Light"
            onPress={() => Alert.alert('Theme', 'TRILLION is light-only for now. A dark theme is coming soon.')}
          />
          <Row
            icon="download-outline"
            label="Account Management"
            onPress={() => router.push('/settings/account')}
            last
          />
        </Section>
      </ScrollView>
    </SafeAreaView>
    </GlassBackdrop>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  body: { padding: space(2), paddingBottom: space(5) },
});
