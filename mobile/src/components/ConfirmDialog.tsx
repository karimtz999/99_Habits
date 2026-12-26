import React from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { colors, softShadow } from '@/theme';

type ConfirmDialogProps = {
  visible: boolean;
  eyebrow?: string;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * Small centered confirmation dialog used for destructive actions
 * (resetting an account, stopping a repeating plan).
 */
export function ConfirmDialog({
  visible,
  eyebrow,
  title,
  message,
  confirmLabel,
  cancelLabel = 'keep it',
  destructive = true,
  busy = false,
  error = null,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.root}>
        <Pressable
          style={styles.backdrop}
          accessibilityLabel="Close confirmation"
          onPress={busy ? undefined : onCancel}
        />
        <View style={styles.card} accessibilityViewIsModal>
          {eyebrow ? (
            <AppText weight="semibold" style={styles.eyebrow}>
              {eyebrow}
            </AppText>
          ) : null}
          <AppText weight="semibold" style={styles.title}>
            {title}
          </AppText>
          <AppText style={styles.message}>{message}</AppText>

          {error ? (
            <View style={styles.errorBox}>
              <AppText style={styles.errorText}>{error}</AppText>
            </View>
          ) : null}

          <View style={styles.actions}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={cancelLabel}
              disabled={busy}
              onPress={onCancel}
              style={({ pressed }) => [
                styles.button,
                styles.cancelButton,
                pressed && styles.pressed,
                busy && styles.disabled,
              ]}
            >
              <AppText weight="semibold" style={styles.cancelText}>
                {cancelLabel}
              </AppText>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel={confirmLabel}
              disabled={busy}
              onPress={onConfirm}
              style={({ pressed }) => [
                styles.button,
                destructive ? styles.dangerButton : styles.confirmButton,
                pressed && styles.pressed,
                busy && styles.disabled,
              ]}
            >
              {busy ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <AppText weight="semibold" style={styles.confirmText}>
                  {confirmLabel}
                </AppText>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 26,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(17, 17, 20, 0.52)',
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 22,
    paddingBottom: 18,
    ...softShadow,
  },
  eyebrow: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.5,
    color: colors.green,
    marginBottom: 6,
  },
  title: {
    fontSize: 23,
    lineHeight: 29,
    letterSpacing: -0.5,
    color: colors.ink,
  },
  message: {
    fontSize: 14,
    lineHeight: 21,
    color: '#5B5B62',
    marginTop: 8,
  },
  errorBox: {
    backgroundColor: colors.dangerSoft,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
  },
  errorText: {
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.danger,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  button: {
    flex: 1,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelButton: {
    backgroundColor: colors.surfaceMuted,
  },
  confirmButton: {
    backgroundColor: colors.ink,
  },
  dangerButton: {
    backgroundColor: colors.danger,
  },
  cancelText: {
    fontSize: 14.5,
    color: colors.ink,
  },
  confirmText: {
    fontSize: 14.5,
    color: '#FFFFFF',
  },
  pressed: {
    opacity: 0.82,
  },
  disabled: {
    opacity: 0.6,
  },
});
