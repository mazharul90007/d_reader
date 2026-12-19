import { Link } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import {
  GOAL_OPTIONS,
  setGoalMinutes,
  useReadingGoal,
} from '@/services/reading-goal/reading-goal';
import type { DocumentItem } from '@/types/document';

const DOTS = 140;
const DOT = 12;
const MAX_RADIUS = 190;

/** Hours and minutes, like 1:05. Seconds are not shown. */
function clock(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

/** Home screen card: today's reading time against the daily goal, and the last seven days. */
export function ReadingGoalCard({ book }: { book?: DocumentItem }) {
  const theme = useTheme();
  const { goalMinutes, goalSeconds, days, todaySeconds, streak } = useReadingGoal();
  const [picking, setPicking] = useState(false);
  const [custom, setCustom] = useState('');
  const customMinutes = Number.parseInt(custom, 10);
  const customValid = customMinutes >= 1 && customMinutes <= 600;
  const saveCustom = () => {
    if (!customValid) return;
    setGoalMinutes(customMinutes);
    setCustom('');
    setPicking(false);
  };
  const [width, setWidth] = useState(0);

  const progress = Math.min(todaySeconds / goalSeconds, 1);
  const lit = Math.round(progress * DOTS);
  const radius = Math.min(Math.max(width - DOT, 0) / 2, MAX_RADIUS);

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <ThemedText accessibilityRole="header" style={styles.title}>
        Reading Goals
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.subtitle}>
        Read every day and finish more books.
      </ThemedText>

      <View style={styles.arcBox} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        {radius > 0 && (
          <View style={{ width: radius * 2 + DOT, height: radius + DOT }}>
            {Array.from({ length: DOTS }, (_, i) => {
              const angle = Math.PI - (i / (DOTS - 1)) * Math.PI;
              return (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    {
                      left: radius + radius * Math.cos(angle),
                      top: radius - radius * Math.sin(angle),
                      backgroundColor: i < lit ? theme.primary : theme.border,
                    },
                  ]}
                />
              );
            })}
            <View style={styles.center}>
              <ThemedText style={styles.todayLabel}>Today&apos;s Reading</ThemedText>
              <ThemedText style={styles.time}>{clock(todaySeconds)}</ThemedText>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Change daily reading goal"
                onPress={() => setPicking(true)}
              >
                <ThemedText type="smallBold" themeColor="textSecondary">
                  {progress >= 1 ? 'Goal reached! ' : ''}of your {goalMinutes}-minute goal ›
                </ThemedText>
              </Pressable>
            </View>
          </View>
        )}
      </View>

      {book && (
        <Link href={{ pathname: '/reader/[id]', params: { id: book.id } }} asChild>
          <Pressable
            accessibilityRole="button"
            style={StyleSheet.flatten([styles.keep, { backgroundColor: theme.backgroundElement }])}
          >
            <ThemedText type="smallBold">Keep Reading</ThemedText>
            <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
              {book.title}
            </ThemedText>
          </Pressable>
        </Link>
      )}

      <View style={styles.week}>
        {days.map((day) => (
          <View
            key={day.key}
            style={[
              styles.day,
              {
                backgroundColor: day.met ? theme.primary : theme.backgroundElement,
                borderColor: day.isToday ? theme.primary : 'transparent',
              },
            ]}
          >
            <ThemedText
              type="smallBold"
              style={{ color: day.met ? theme.onPrimary : theme.text }}
            >
              {day.label}
            </ThemedText>
          </View>
        ))}
      </View>
      <ThemedText style={styles.streak}>
        {streak > 0 ? `${streak}-day streak` : 'Start a new streak'}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        Read daily and set new records.
      </ThemedText>

      <Modal transparent animationType="fade" visible={picking} onRequestClose={() => setPicking(false)}>
        <Pressable style={styles.backdrop} onPress={() => setPicking(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <ThemedText style={styles.title}>Daily reading goal</ThemedText>
            <View style={styles.options}>
              {GOAL_OPTIONS.map((minutes) => {
                const selected = minutes === goalMinutes;
                return (
                  <Pressable
                    key={minutes}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => {
                      setGoalMinutes(minutes);
                      setPicking(false);
                    }}
                    style={[
                      styles.option,
                      { backgroundColor: selected ? theme.primary : theme.backgroundElement },
                    ]}
                  >
                    <ThemedText
                      type="smallBold"
                      style={{ color: selected ? theme.onPrimary : theme.text }}
                    >
                      {minutes} min
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Or set your own time
            </ThemedText>
            <View style={styles.customRow}>
              <TextInput
                value={custom}
                onChangeText={(text) => setCustom(text.replace(/\D/g, '').slice(0, 3))}
                onSubmitEditing={saveCustom}
                keyboardType="number-pad"
                placeholder="Minutes"
                placeholderTextColor={theme.textSecondary}
                maxLength={3}
                style={[
                  styles.input,
                  { color: theme.text, backgroundColor: theme.backgroundElement },
                ]}
              />
              <Pressable
                accessibilityRole="button"
                disabled={!customValid}
                onPress={saveCustom}
                style={[styles.option, { backgroundColor: theme.primary }, !customValid && { opacity: 0.4 }]}
              >
                <ThemedText type="smallBold" style={{ color: theme.onPrimary }}>
                  Set goal
                </ThemedText>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingVertical: 24,
    paddingHorizontal: 14,
    gap: 6,
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
  },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '800', textAlign: 'center' },
  subtitle: { textAlign: 'center' },
  arcBox: { alignSelf: 'stretch', alignItems: 'center', marginTop: 20 },
  dot: { position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2 },
  center: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 6,
    alignItems: 'center',
    gap: 2,
  },
  todayLabel: { fontSize: 18, fontWeight: '700' },
  time: { fontSize: 54, lineHeight: 62, fontWeight: '800' },
  keep: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 24,
    marginTop: 14,
  },
  week: { flexDirection: 'row', gap: 10, marginTop: 20 },
  day: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  streak: { fontSize: 18, fontWeight: '700', marginTop: 12 },
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 24,
  },
  sheet: {
    alignSelf: 'stretch',
    padding: 20,
    gap: 16,
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
  },
  customRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  input: { flex: 1, paddingVertical: 10, paddingHorizontal: 16, borderRadius: 18, fontSize: 16 },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  option: { paddingVertical: 10, paddingHorizontal: 16, borderRadius: 18 },
});
