export { default as AppIcon } from './AppIcon.vue';
export type { AppIconName } from './AppIcon.vue';
export { default as BaseButton } from './BaseButton.vue';
export { default as BaseDialog } from './BaseDialog.vue';
export { default as LoadingIndicator } from './LoadingIndicator.vue';
export { default as StatusBadge } from './StatusBadge.vue';

export function formatDate(value?: string | null): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

export function formatDateOnly(value?: string | null): string {
  if (!value) return '—';
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(value));
}
