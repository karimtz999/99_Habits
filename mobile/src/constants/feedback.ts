import Constants from 'expo-constants';
import { Linking, Platform } from 'react-native';

/** Every in-app feedback message is addressed straight to this Gmail inbox. */
export const FEEDBACK_EMAIL = 'abdelkarimelfar1@gmail.com';

export type FeedbackKind = 'bug' | 'idea' | 'other';

export const FEEDBACK_KINDS: ReadonlyArray<{
  id: FeedbackKind;
  label: string;
  subject: string;
}> = [
  { id: 'bug', label: 'bug', subject: '[Task Streak beta] Bug report' },
  { id: 'idea', label: 'idea', subject: '[Task Streak beta] Idea' },
  { id: 'other', label: 'other', subject: '[Task Streak beta] Feedback' },
];

type FeedbackInput = {
  kind: FeedbackKind;
  message: string;
  /** The signed-in account email, added as context so a reply can reach the tester. */
  userEmail?: string | null;
};

function appDetails(userEmail?: string | null): string[] {
  const version = Constants.expoConfig?.version ?? '1.0.0';
  return [
    `App: Task Streak ${version} · ${Platform.OS} ${Platform.Version}`,
    userEmail ? `Account: ${userEmail}` : null,
  ].filter((line): line is string => Boolean(line));
}

export function feedbackSubject(kind: FeedbackKind): string {
  return FEEDBACK_KINDS.find((item) => item.id === kind)?.subject ?? FEEDBACK_KINDS[2].subject;
}

export function buildFeedbackBody({ message, userEmail }: Omit<FeedbackInput, 'kind'>): string {
  const trimmed = message.trim();
  return [trimmed || '(write your message here)', '', '---', ...appDetails(userEmail)].join('\n');
}

/** `mailto:` link — opens Gmail (or the default mail app) with everything prefilled. */
export function buildFeedbackMailto(input: FeedbackInput): string {
  const subject = feedbackSubject(input.kind);
  const body = buildFeedbackBody(input);
  return `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** Gmail web compose link, used on the web preview where no mail app is registered. */
export function buildFeedbackGmailUrl(input: FeedbackInput): string {
  const subject = feedbackSubject(input.kind);
  const body = buildFeedbackBody(input);
  return (
    'https://mail.google.com/mail/?view=cm&fs=1' +
    `&to=${encodeURIComponent(FEEDBACK_EMAIL)}` +
    `&su=${encodeURIComponent(subject)}` +
    `&body=${encodeURIComponent(body)}`
  );
}

/**
 * Opens the user's mail composer addressed to FEEDBACK_EMAIL.
 * Native (Android/iOS) uses `mailto:` so Gmail or whichever mail app is
 * installed handles it; web opens Gmail compose in a new tab.
 */
export async function openFeedbackComposer(input: FeedbackInput): Promise<void> {
  if (Platform.OS === 'web') {
    const open = (globalThis as { open?: (url: string, target?: string, features?: string) => unknown })
      .open;
    if (open) {
      open(buildFeedbackGmailUrl(input), '_blank', 'noopener,noreferrer');
      return;
    }
  }
  await Linking.openURL(buildFeedbackMailto(input));
}
