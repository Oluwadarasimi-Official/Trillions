import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { GlassBackdrop } from '../../src/components/Glass';
import { BackHeader } from '../../src/components/TopBar';
import { supabase } from '../../src/lib/supabase';
import { useSession } from '../../src/lib/session';
import { colors, space, type } from '../../src/theme';

/**
 * Usage and plan — Hark-style usage screen, TRILLION version. TRILLION has no
 * paid plan and no usage caps, so there is no upsell card here: it shows the real
 * message counts for today and this month (from the messages table), the reset
 * times, and a plain "TRILLION free" card.
 */
export default function Usage() {
  const { session } = useSession();
  const [today, setToday] = useState<number | null>(null);
  const [month, setMonth] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const uid = session?.user?.id;
    if (!uid) return;
    setError(null);
    try {
      const now = new Date();
      const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const [d, m] = await Promise.all([
        supabase.from('messages').select('id', { count: 'exact', head: true }).eq('owner_id', uid).gte('created_at', dayStart),
        supabase.from('messages').select('id', { count: 'exact', head: true }).eq('owner_id', uid).gte('created_at', monthStart),
      ]);
      if (d.error) throw d.error;
      if (m.error) throw m.error;
      setToday(d.count ?? 0);
      setMonth(m.count ?? 0);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [session?.user?.id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  useEffect(() => {
    load();
  }, [load]);

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dailyReset = tomorrow.toLocaleDateString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit' });
  const nextMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
  const monthlyReset = nextMonth.toLocaleDateString(undefined, { month: 'long', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  // Bars are honest: today's share of this month's messages (today is a subset of month).
  const dayShare = month && month > 0 && today !== null ? Math.min(1, today / month) : today ? 1 : 0;

  return (
    <GlassBackdrop>
      <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
        <BackHeader title="" />
        <ScrollView
          contentContainerStyle={s.body}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.ink} />}
        >
          <Text style={s.h}>TRILLION <Text style={s.italic}>free</Text></Text>

          <View style={s.card}>
            <Text style={s.statLabel}>{today === null ? '—' : `${today} ${today === 1 ? 'message' : 'messages'}`} today</Text>
            <View style={s.bar}>
              <View style={[s.fill, { width: `${Math.max(dayShare * 100, today ? 4 : 0)}%` }]} />
            </View>
            <Text style={s.reset}>Daily resets — {dailyReset}</Text>
            <View style={s.divider} />
            <Text style={s.statLabel}>{month === null ? '—' : `${month} ${month === 1 ? 'message' : 'messages'}`} this month</Text>
            <View style={[s.bar, s.barThick]}>
              <View style={[s.fill, { width: '100%' }]} />
            </View>
            <Text style={s.reset}>Monthly resets — {monthlyReset}</Text>
          </View>

          <View style={[s.card, s.freeCard]}>
            <Text style={s.freeTitle}>TRILLION free</Text>
            <Text style={s.freeBody}>No monthly fee, no usage cap. Your usage is counted in messages, so you can always see what you’ve used.</Text>
          </View>
          {!!error && <Text style={s.error}>{error}</Text>}
        </ScrollView>
      </SafeAreaView>
    </GlassBackdrop>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: 'transparent' },
  body: { paddingHorizontal: space(2), paddingBottom: space(5) },
  h: { fontSize: 24, lineHeight: 30, fontWeight: '500', color: colors.text, letterSpacing: -0.4, marginTop: space(1), marginBottom: space(2) },
  italic: { fontStyle: 'italic', fontWeight: '400', color: colors.textMuted },
  card: { borderRadius: 26, backgroundColor: colors.card, borderWidth: StyleSheet.hairlineWidth * 2, borderColor: colors.glassLine, padding: space(2) },
  statLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  bar: { height: 3, borderRadius: 2, backgroundColor: 'rgba(17,18,20,0.08)', marginTop: space(1), overflow: 'hidden' },
  barThick: { height: 6 },
  fill: { height: '100%', backgroundColor: colors.ink, borderRadius: 2 },
  reset: { ...type.caption, color: colors.textMuted, marginTop: space(0.75) },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: 'rgba(17,18,20,0.09)', marginVertical: space(1.75) },
  freeCard: { backgroundColor: colors.ink, borderColor: 'transparent', marginTop: space(1.5), padding: space(2.25) },
  freeTitle: { fontSize: 20, fontWeight: '700', color: '#fff', letterSpacing: -0.3 },
  freeBody: { ...type.secondary, color: 'rgba(255,255,255,0.75)', marginTop: space(0.75) },
  error: { ...type.caption, color: colors.danger, marginTop: space(1.5), marginHorizontal: space(0.5) },
});
