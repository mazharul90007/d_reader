import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Props = {
  /** The current title, without the file ending. */
  title: string;
  /** The file ending that stays, such as ".pdf". */
  extension: string;
  /** What the rename changes, shown under the field. */
  note: string;
  onCancel: () => void;
  /** Resolves to true when the rename worked, which closes the dialog. */
  onSave: (title: string) => Promise<boolean>;
};

/** Mount it with a `key` per item. Asks for a new name. The extension is kept, so only the title is typed. */
export function RenameDialog({ title: current, extension, note, onCancel, onSave }: Props) {
  const theme = useTheme();
  const [title, setTitle] = useState(current);
  const [saving, setSaving] = useState(false);

  const valid = title.trim().length > 0 && !/[\\/]/.test(title) && !title.trim().startsWith('.');
  const changed = title.trim() !== current;

  const save = async () => {
    if (!valid || !changed || saving) return;
    setSaving(true);
    const done = await onSave(title);
    setSaving(false);
    if (done) onCancel();
  };

  return (
    <Modal transparent visible animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityLabel="Cancel" />
        <View style={[styles.card, { backgroundColor: theme.surface }]}>
          <ThemedText type="subtitle" style={styles.heading}>
            Rename file
          </ThemedText>
          <TextInput
            autoFocus
            selectTextOnFocus
            value={title}
            onChangeText={setTitle}
            onSubmitEditing={save}
            accessibilityLabel="File name"
            selectionColor={theme.primary}
            autoCorrect={false}
            style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          />
          <ThemedText type="small" themeColor="textSecondary">
            The file keeps its {extension || 'type'} ending. {note}
          </ThemedText>
          <View style={styles.buttons}>
            <Pressable accessibilityRole="button" onPress={onCancel} style={styles.button}>
              <ThemedText themeColor="textSecondary">Cancel</ThemedText>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !valid || !changed || saving }}
              disabled={!valid || !changed || saving}
              onPress={save}
              style={[
                styles.button,
                styles.save,
                { backgroundColor: theme.primary },
                (!valid || !changed || saving) && styles.disabled,
              ]}>
              <ThemedText themeColor="onPrimary">Rename</ThemedText>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.four,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  card: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  heading: {
    fontSize: 20,
    lineHeight: 26,
  },
  input: {
    height: 48,
    paddingHorizontal: 12,
    fontSize: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Spacing.two,
  },
  buttons: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  button: {
    paddingHorizontal: 16,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  save: {},
  disabled: {
    opacity: 0.4,
  },
});
