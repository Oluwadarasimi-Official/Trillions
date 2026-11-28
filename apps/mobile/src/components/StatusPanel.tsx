import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { API } from '../lib/api';
import { colors, space, type } from '../theme';

/**
 * TRILLION Status — Hark-style stat card. Pings the live API and reports the real
 * answer time; the app tile reads the version/build from this binary, never a guess.
 */
export function StatusPanel() {
  const [api, setApi] = useState<{ ok: boolean; ms: number; ago: string } | null>(null);
  const version = Constants.expoConfig?.version ?? '—';
  const build = (Constants.expoConfig?.android as { versionCode?: number } | undefined)?.versionCode;

  useEffect(() => {
    let live = true;
    const t0 = Date.now();
    fetch(`${API}/health`, { method: 'GET' })
      .then((r) => {
        if (live) setApi({ ok: r.ok, ms: Date.now() - t0, ago: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
      })
      .catch(() => {
        if (live) setApi({ ok: false, ms: Date.now() - t0, ago: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
      });
    return () => {
      live = false;
    };
  }, []);

  const open = (url: string) => Linking.openURL(url).catch(() => {});

  return (
    <View>
      <View style={s.head}>
        <Ionicons name="pulse-outline" size={15} color={colors.accentDark} />
        <Text style={s.title} numberOfLines={1}>TRILLION Status</Text>
      </View>
      <View style={s.tiles}>
        <View style={s.tile}>
          <Text style={s.tileLabel}>API</Text>
          <Text style={s.tileValue} numberOfLines={1}>{api === null ? 'Checking…' : api.ok ? 'Awake' : 'Unreachable'}</Text>
          <Text style={s.tileSub} numberOfLines={1}>
            {api === null ? 'Pinging the server' : api.ok ? `Answered in ${(api.ms / 1000).toFixed(1)}s · ${api.ago}` : `No answer · ${api.ago}`}
          </Text>
        </View>
        <View style={s.tile}>
          <Text style={s.tileLabel}>Android build</Text>
          <Text style={s.tileValue} numberOfLines={1}>{version}</Text>
          <Text style={s.tileSub} numberOfLines={1}>{build ? `Build ${build}` : 'This device'}</Text>
        </View>
      </View>
      <View style={s.actions}>
        <Pressable onPress={() => open(`${API}/health`)} style={({ pressed }) => [s.btn, pressed && s.pressed]}>
          <Text style={s.btnText}>API Health</Text>
        </Pressable>
        <Pressable onPress={() => open(API)} style={({ pressed }) => [s.btn, pressed && s.pressed]}>
          <Text style={s.btnText}>API Root</Text>
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: space(1) },
  title: { flex: 1, fontSize: 14, color: colors.text, fontWeight: '600' },
  tiles: { flexDirection: 'row', gap: space(1) },
  tile: { flex: 1, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.55)', padding: space(1.25), gap: 2 },
  tileLabel: { ...type.micro, color: colors.textMuted, textTransform: 'uppercase' },
  tileValue: { fontSize: 16, lineHeight: 21, fontWeight: '700', color: colors.text },
  tileSub: { ...type.caption, color: colors.textMuted },
  actions: { flexDirection: 'row', gap: space(1), marginTop: space(1.25) },
  btn: { flex: 1, height: 38, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.55)', borderWidth: StyleSheet.hairlineWidth, borderColor: colors.glassLine, alignItems: 'center', justifyContent: 'center' },
  btnText: { ...type.caption, color: colors.text, fontWeight: '600' },
  pressed: { opacity: 0.65 },
});
