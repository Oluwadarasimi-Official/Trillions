import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { colors, space, type } from '../theme';

type Wx = { place: string; condition: string; temp: number; sunset: string } | null;

const CODES: Record<number, string> = {
  0: 'Clear Sky',
  1: 'Mainly Clear',
  2: 'Partly Cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Foggy',
  51: 'Light Drizzle',
  53: 'Drizzle',
  55: 'Drizzle',
  61: 'Light Rain',
  63: 'Rain',
  65: 'Heavy Rain',
  71: 'Light Snow',
  73: 'Snow',
  75: 'Heavy Snow',
  80: 'Light Showers',
  81: 'Showers',
  82: 'Heavy Showers',
  95: 'Thunderstorm',
};

/**
 * Weather for where the device actually is — device GPS + Open-Meteo (no key).
 * Never falls back to a hard-coded city: without permission it says so and offers
 * to ask again. Temperatures in °C.
 */
export function WeatherPanel() {
  const [wx, setWx] = useState<Wx>(null);
  const [state, setState] = useState<'loading' | 'denied' | 'error' | 'ready'>('loading');

  const load = async () => {
    setState('loading');
    try {
      const perm = await Location.requestForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        setState('denied');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = pos.coords;
      const [geo, res] = await Promise.all([
        Location.reverseGeocodeAsync({ latitude, longitude }).catch(() => []),
        fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,weather_code&daily=sunset&timezone=auto`,
        ).then((r) => r.json()),
      ]);
      const place =
        geo[0]?.city || geo[0]?.subregion || geo[0]?.region || geo[0]?.country || 'Your location';
      const sunsetRaw: string | undefined = res?.daily?.sunset?.[0];
      const sunset = sunsetRaw
        ? new Date(sunsetRaw).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
        : '—';
      setWx({
        place,
        condition: CODES[res?.current?.weather_code as number] ?? '—',
        temp: Math.round(res?.current?.temperature_2m ?? 0),
        sunset,
      });
      setState('ready');
    } catch {
      setState('error');
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <View>
      <View style={s.head}>
        <Ionicons name="partly-sunny-outline" size={15} color={colors.accentDark} />
        <Text style={s.title} numberOfLines={1}>Weather</Text>
      </View>
      {state === 'ready' && wx ? (
        <>
          <Text style={s.place} numberOfLines={1}>{wx.place}</Text>
          <View style={s.row}>
            <Text style={s.temp}>{wx.temp}°</Text>
            <View style={s.col}>
              <Text style={s.condition}>{wx.condition}</Text>
              <Text style={s.sunset}>Sunset {wx.sunset}</Text>
            </View>
          </View>
        </>
      ) : state === 'denied' ? (
        <Pressable onPress={load} style={({ pressed }) => pressed && s.pressed}>
          <Text style={s.bodyText}>Location is off — weather needs your location to show the right place.</Text>
          <Text style={s.link}>Tap to allow location</Text>
        </Pressable>
      ) : state === 'error' ? (
        <Pressable onPress={load} style={({ pressed }) => pressed && s.pressed}>
          <Text style={s.bodyText}>Couldn’t load the weather right now.</Text>
          <Text style={s.link}>Tap to retry</Text>
        </Pressable>
      ) : (
        <Text style={s.bodyText}>Checking the weather where you are…</Text>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: space(0.5) },
  title: { flex: 1, fontSize: 14, color: colors.text, fontWeight: '600' },
  place: { fontSize: 15, fontWeight: '600', color: colors.text },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: space(1.5), marginTop: 2 },
  temp: { fontSize: 34, lineHeight: 38, fontWeight: '700', color: colors.text, letterSpacing: -0.5 },
  col: { paddingBottom: 4 },
  condition: { ...type.secondary, fontWeight: '600', color: colors.text },
  sunset: { ...type.caption, color: colors.textMuted },
  bodyText: { ...type.secondary, color: colors.textMuted },
  link: { ...type.secondary, color: colors.link, fontWeight: '600', marginTop: 6 },
  pressed: { opacity: 0.65 },
});
