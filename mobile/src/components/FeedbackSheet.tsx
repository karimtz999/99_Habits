import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/AppText';
import {
  FEEDBACK_EMAIL,
  FEEDBACK_KINDS,
  openFeedbackComposer,
  type FeedbackKind,
} from '@/constants/feedback';
import { useApp } from '@/context/AppContext';
import { useAuth } from '@/context/AuthContext';
import { colors, softShadow } from '@/theme';
import { hapticSelect } from '@/utils/haptics';

/**
 * Bottom sheet that composes a feedback email for abdelkarimelfar1@gmail.com.
 * It never sends silently: it opens Gmail (or the default mail app) with the
 * subject and message prefilled, and the tester presses send there.
 */
export function FeedbackSheet() {
  const insets = useSafeAreaInsets();
  const { feedbackVisible, closeFeedback, showToast } = useApp();
  const { user } = useAuth();
  const [kind, setKind] = useState<FeedbackKind>('bug');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [opening, setOpening] = useState(false);

  // Fresh sheet every time it opens (prevents stale errors from a failed attempt).
  useEffect(() => {
    if (feedbackVisible) {
      setError(null);
      setOpening(false);
    }
  }, [feedbackVisible]);

  const handleClose = () => {
    if (opening) return;
    setError(null);
    closeFeedback();
  };

  const handleSend = async () => {
    if (opening) return;
    hapticSelect();
    setOpening(true);
    setError(null);
    try {
      await openFeedbackComposer({ kind, message, userEmail: user?.email ?? null });
      setMessage('');
      closeFeedback();
      showToast('Opening Gmail — press send to deliver your feedback');
    } catch {
      setError(`Couldn't open an email app on this device. You can email ${FEEDBACK_EMAIL} directly.`);
    } finally {
      setOpening(false);
    }
  };

  return (
    <Modal
      visible={feedbackVisible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        style={styles.modalRoot}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable
          style={styles.backdrop}
          accessibilityLabel="Dismiss feedback"
          onPress={handleClose}
        />

        <View
          style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 18) + 8 }]}
          testID="feedback-sheet"
        >
          <View style={styles.handle} />

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.sheetContent}
          >
            <View style={styles.headRow}>
              <View style={styles.headCopy}>
                <AppText weight="semibold" style={styles.eyebrow}>
                  sent straight to Gmail
                </AppText>
                <AppText weight="semibold" style={styles.title} allowFontScaling={false}>
                  send feedback
                </AppText>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close feedback sheet"
                hitSlop={8}
                onPress={handleClose}
                style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}
              >
                <Ionicons name="close" size={20} color={colors.ink} />
              </Pressable>
            </View>

            <AppText style={styles.intro}>
              Found a bug or have an idea? Write it here and tap the button — Gmail opens with your
              message ready to send to the developer.
            </AppText>

            <View style={styles.mailBox} accessible accessibilityLabel={`Feedback goes to ${FEEDBACK_EMAIL}`}>
              <View style={styles.mailIcon}>
                <Ionicons name="mail-outline" size={16} color={colors.green} />
              </View>
              <View style={styles.mailCopy}>
                <AppText weight="semibold" style={styles.mailLabel}>
                  goes directly to
                </AppText>
                <AppText weight="semibold" selectable style={styles.mailAddress}>
                  {FEEDBACK_EMAIL}
                </AppText>
              </View>
            </View>

            <AppText weight="semibold" style={styles.label}>
              what is it about?
            </AppText>
            <View style={styles.kindRow}>
              {FEEDBACK_KINDS.map((item) => {
                const active = item.id === kind;
                return (
                  <Pressable
                    key={item.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Feedback type: ${item.label}`}
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      hapticSelect();
                      setKind(item.id);
                    }}
                    style={({ pressed }) => [
                      styles.kindChip,
                      active && styles.kindChipActive,
                      pressed && !active && styles.pressed,
                    ]}
                  >
                    <AppText
                      weight="semibold"
                      style={[styles.kindText, active && styles.kindTextActive]}
                    >
                      {item.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>

            <AppText weight="semibold" style={styles.label}>
              your message <AppText style={styles.optional}>· optional, you can finish it in Gmail</AppText>
            </AppText>
            <TextInput
              value={message}
              onChangeText={(text) => {
                setMessage(text);
                if (error) setError(null);
              }}
              placeholder="What happened? What did you expect? What idea do you have?"
              placeholderTextColor="#ADADB4"
              multiline
              textAlignVertical="top"
              maxLength={1500}
              editable={!opening}
              selectionColor={colors.green}
              style={styles.input}
              accessibilityLabel="Feedback message"
              testID="feedback-message-input"
            />

            {error ? (
              <View style={styles.errorRow}>
                <Ionicons name="alert-circle-outline" size={17} color={colors.danger} />
                <AppText style={styles.errorText}>{error}</AppText>
              </View>
            ) : null}

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open Gmail and send feedback"
              accessibilityState={{ disabled: opening }}
              disabled={opening}
              onPress={() => void handleSend()}
              style={({ pressed }) => [
                styles.primaryButton,
                opening && styles.buttonIdle,
                pressed && styles.buttonPressed,
              ]}
              testID="feedback-open-mail-button"
            >
              <View style={styles.gmailDot}>
                <Ionicons name="mail" size={15} color="#EA4335" />
              </View>
              <AppText weight="semibold" style={styles.primaryText}>
                {opening ? 'opening Gmail…' : 'open Gmail & send'}
              </AppText>
            </Pressable>

            <AppText style={styles.footnote}>
              Gmail opens with your message already addressed. Press send there and it lands in{' '}
              {FEEDBACK_EMAIL}.
            </AppText>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(17, 17, 20, 0.5)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingTop: 10,
    paddingHorizontal: 22,
    maxHeight: '92%',
    ...softShadow,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 5,
    borderRadius: 3,
    backgroundColor: '#DADAE0',
    marginBottom: 12,
  },
  sheetContent: {
    paddingBottom: 8,
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headCopy: {
    flex: 1,
  },
  eyebrow: {
    fontSize: 12.5,
    lineHeight: 17,
    letterSpacing: 0.6,
    color: colors.green,
  },
  title: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -1.2,
    color: colors.ink,
    marginTop: 2,
  },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  intro: {
    fontSize: 14,
    lineHeight: 20,
    color: '#5B5B62',
    marginTop: 8,
  },
  mailBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#DDF2E8',
    borderRadius: 18,
    paddingHorizontal: 13,
    paddingVertical: 11,
    marginTop: 14,
  },
  mailIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mailCopy: {
    flex: 1,
    minWidth: 0,
  },
  mailLabel: {
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.3,
    color: '#3E7A68',
  },
  mailAddress: {
    fontSize: 14.5,
    lineHeight: 19,
    color: '#0B5A43',
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.3,
    color: colors.muted,
    marginTop: 16,
    marginBottom: 7,
  },
  optional: {
    fontSize: 11.5,
    color: '#A2A2A8',
  },
  kindRow: {
    flexDirection: 'row',
    gap: 8,
  },
  kindChip: {
    height: 40,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindChipActive: {
    backgroundColor: colors.ink,
  },
  kindText: {
    fontSize: 13.5,
    color: '#55555D',
  },
  kindTextActive: {
    color: '#FFFFFF',
  },
  input: {
    minHeight: 112,
    maxHeight: 190,
    borderRadius: 16,
    backgroundColor: colors.surfaceMuted,
    paddingHorizontal: 15,
    paddingTop: 13,
    paddingBottom: 13,
    fontSize: 15,
    lineHeight: 21,
    fontFamily: 'Inter_500Medium',
    color: colors.ink,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 7,
    marginTop: 12,
    backgroundColor: colors.dangerSoft,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: colors.danger,
  },
  primaryButton: {
    height: 56,
    borderRadius: 20,
    backgroundColor: colors.ink,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 16,
  },
  buttonIdle: {
    opacity: 0.6,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.99 }],
  },
  gmailDot: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 16,
    letterSpacing: -0.1,
  },
  footnote: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 10,
    paddingHorizontal: 6,
  },
  pressed: {
    opacity: 0.7,
  },
});
