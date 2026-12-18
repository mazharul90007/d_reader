import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import { createContext, useContext, useState, type PropsWithChildren, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { InfoPopup, type Info } from '@/components/ui/info-popup';
import { Screen } from '@/components/ui/screen';
import { ThemePicker } from '@/components/ui/theme-picker';
import { BottomTabInset, Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { FONT_SIZES, useFontSize } from '@/hooks/use-font-size';
import { usePageTheme } from '@/hooks/use-page-color';
import { useTheme } from '@/hooks/use-theme';
import {
  backupSupported,
  canSaveToFolder,
  exportBackup,
  importBackup,
} from '@/services/backup/backup-service';
import { BackupError, type ExportTarget } from '@/services/backup/types';

import { expo as appConfig } from '../../../../app.json';

type Icon = SymbolViewProps['name'];

export function SettingsScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [fontSize, setFontSize] = useFontSize();
  const page = usePageTheme();
  const index = FONT_SIZES.indexOf(fontSize);
  const [info, setInfo] = useState<Info | null>(null);

  const stepButton = (step: -1 | 1) => {
    const next = FONT_SIZES[index + step];
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={step < 0 ? 'Decrease font size' : 'Increase font size'}
        accessibilityState={{ disabled: next === undefined }}
        disabled={next === undefined}
        hitSlop={6}
        onPress={() => setFontSize(next)}
        style={({ pressed }) => [
          styles.stepButton,
          (pressed || next === undefined) && styles.dimmed,
        ]}
      >
        <SymbolView
          name={
            step < 0
              ? { ios: 'minus', android: 'remove', web: 'remove' }
              : { ios: 'plus', android: 'add', web: 'add' }
          }
          size={20}
          tintColor={theme.primary}
        />
      </Pressable>
    );
  };

  return (
    <Screen title="Settings" overlay={<InfoPopup info={info} onClose={() => setInfo(null)} />}>
      <InfoContext value={setInfo}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: insets.bottom + BottomTabInset + Spacing.four },
          ]}
        >
          <Section title="Appearance" info="Light or dark mode follows your device setting.">
            <ThemePicker />
          </Section>

          <Section title="Reading" info="Applies to EPUB, Word, Markdown and text files.">
            <Row
              icon={{
                ios: 'textformat.size',
                android: 'format_size',
                web: 'format_size',
              }}
              label="Font size"
            >
              <View style={[styles.stepper, { backgroundColor: theme.backgroundElement }]}>
                {stepButton(-1)}
                <ThemedText type="smallBold" style={styles.stepValue}>
                  {fontSize}
                </ThemedText>
                {stepButton(1)}
              </View>
            </Row>
            <Divider inset={0} />
            <View style={styles.previewArea}>
              <View
                style={[
                  styles.preview,
                  {
                    backgroundColor: page.background,
                    borderColor: theme.border,
                  },
                ]}
              >
                <ThemedText
                  allowFontScaling={false}
                  style={[styles.previewLabel, { color: page.text }]}
                >
                  PREVIEW
                </ThemedText>
                <ThemedText
                  allowFontScaling={false}
                  style={[
                    styles.previewText,
                    {
                      color: page.text,
                      fontSize,
                      lineHeight: Math.round(fontSize * 1.6),
                    },
                  ]}
                >
                  Alice was beginning to get very tired of sitting by her sister on the bank.
                </ThemedText>
              </View>
            </View>
          </Section>

          {backupSupported && <BackupSection />}

          <Section title="About">
            <Row
              icon={{
                ios: 'doc.text',
                android: 'description',
                web: 'description',
              }}
              label="Supported formats"
            >
              <ThemedText type="small" themeColor="textSecondary" style={styles.rowValue}>
                PDF, EPUB, DOCX, DOC, MD, TXT
              </ThemedText>
            </Row>
            <Divider />
            <Row icon={{ ios: 'info.circle', android: 'info', web: 'info' }} label="Version">
              <ThemedText type="small" themeColor="textSecondary">
                {appConfig.version}
              </ThemedText>
            </Row>
          </Section>
        </ScrollView>
      </InfoContext>
    </Screen>
  );
}

function BackupSection() {
  const theme = useTheme();
  const [busy, setBusy] = useState<'export' | 'import' | null>(null);

  const run = async (kind: 'export' | 'import', task: () => Promise<void>) => {
    setBusy(kind);
    try {
      await task();
    } catch (error) {
      console.warn(error);
      Alert.alert(
        kind === 'export' ? 'Export failed' : 'Import failed',
        error instanceof BackupError ? error.message : 'Something went wrong. Please try again.',
      );
    } finally {
      setBusy(null);
    }
  };

  const exportTo = (target: ExportTarget) =>
    run('export', async () => {
      const done = await exportBackup(target);
      if (done && target === 'folder')
        Alert.alert('Backup saved', 'It is in the folder you chose.');
    });

  const onExport = () => {
    if (!canSaveToFolder) return exportTo('share');
    Alert.alert(
      'Export backup',
      'Your books, reading positions and settings, in one file.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Share', onPress: () => exportTo('share') },
        { text: 'Save to folder', onPress: () => exportTo('folder') },
      ],
      { cancelable: true },
    );
  };

  const onImport = () =>
    run('import', async () => {
      const result = await importBackup();
      if (!result) return;
      const books = result.added === 1 ? '1 book' : `${result.added} books`;
      Alert.alert(
        'Backup imported',
        result.added > 0
          ? `Added ${books} to your library.`
          : 'All books in this backup were already in your library.',
      );
    });

  const action = (kind: 'export' | 'import', label: string, icon: Icon, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: busy !== null, busy: busy === kind }}
      disabled={busy !== null}
      onPress={onPress}
      style={({ pressed }) => (pressed || (busy !== null && busy !== kind)) && styles.dimmed}
    >
      <Row icon={icon} label={label}>
        {busy === kind ? (
          <ActivityIndicator color={theme.primary} />
        ) : (
          <SymbolView
            name={{
              ios: 'chevron.right',
              android: 'chevron_right',
              web: 'chevron_right',
            }}
            size={16}
            tintColor={theme.textSecondary}
          />
        )}
      </Row>
    </Pressable>
  );

  return (
    <Section
      title="Backup"
      info="Saves your books, reading positions and settings in one file. Importing adds to your library and never deletes books."
    >
      {action(
        'export',
        'Export backup',
        { ios: 'square.and.arrow.up', android: 'upload', web: 'upload' },
        onExport,
      )}
      <Divider />
      {action(
        'import',
        'Import backup',
        { ios: 'square.and.arrow.down', android: 'download', web: 'download' },
        onImport,
      )}
    </Section>
  );
}

/** Lets a section open the info popup that the screen draws over everything. */
const InfoContext = createContext<(info: Info) => void>(() => {});

/**
 * A titled group of settings. The optional `info` text stays out of the way behind an
 * (i) button next to the title.
 */
function Section({ title, info, children }: PropsWithChildren<{ title: string; info?: string }>) {
  const theme = useTheme();
  const showInfo = useContext(InfoContext);

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <ThemedText
          accessibilityRole="header"
          themeColor="textSecondary"
          style={styles.sectionTitle}
        >
          {title.toUpperCase()}
        </ThemedText>
        {info && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`About ${title}`}
            hitSlop={10}
            onPress={() => showInfo({ title: title.toUpperCase(), text: info })}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <SymbolView
              name={{ ios: 'info.circle', android: 'info', web: 'info' }}
              size={17}
              tintColor={theme.textSecondary}
            />
          </Pressable>
        )}
      </View>
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {children}
      </View>
    </View>
  );
}

function Row({ icon, label, children }: { icon: Icon; label: string; children: ReactNode }) {
  const theme = useTheme();

  return (
    <View style={styles.row}>
      <View style={[styles.rowIcon, { backgroundColor: theme.primary }]}>
        <SymbolView name={icon} size={18} tintColor={theme.onPrimary} />
      </View>
      <ThemedText style={styles.rowLabel}>{label}</ThemedText>
      {children}
    </View>
  );
}

function Divider({ inset = 58 }: { inset?: number }) {
  const theme = useTheme();
  return <View style={[styles.divider, { marginLeft: inset, backgroundColor: theme.border }]} />;
}

const styles = StyleSheet.create({
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: Spacing.one,
    gap: 16,
  },
  section: {
    gap: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
  },
  sectionTitle: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.8,
  },
  card: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.6,
  },
  row: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    flexGrow: 1,
    flexShrink: 0,
    fontSize: 15,
    lineHeight: 20,
  },
  rowValue: {
    flexShrink: 1,
    textAlign: 'right',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
  },
  stepButton: {
    width: 40,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: {
    opacity: 0.35,
  },
  stepValue: {
    minWidth: 26,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
  previewArea: {
    padding: 12,
  },
  preview: {
    gap: 8,
    padding: 16,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  previewLabel: {
    opacity: 0.55,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: '600',
    letterSpacing: 1.2,
  },
  previewText: {
    fontFamily: Fonts.serif,
    fontWeight: '400',
  },
});
