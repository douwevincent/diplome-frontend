<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useId } from 'vue';
import AppIcon from './AppIcon.vue';

const props = withDefaults(
  defineProps<{
    title: string;
    eyebrow?: string;
    description?: string;
    size?: 'small' | 'medium' | 'large' | 'wide';
    busy?: boolean;
    closeOnBackdrop?: boolean;
  }>(),
  {
    eyebrow: '',
    description: '',
    size: 'medium',
    busy: false,
    closeOnBackdrop: true,
  },
);

const emit = defineEmits<{
  close: [];
}>();

const dialogId = useId();
const titleId = `base-dialog-title-${dialogId}`;
const descriptionId = `base-dialog-description-${dialogId}`;
const dialog = ref<HTMLElement | null>(null);
const closeButton = ref<HTMLButtonElement | null>(null);
let previouslyFocused: HTMLElement | null = null;
let previousBodyOverflow = '';

const focusableSelector = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

function close(): void {
  if (!props.busy) emit('close');
}

function closeFromBackdrop(): void {
  if (props.closeOnBackdrop) close();
}

function focusableElements(): HTMLElement[] {
  if (!dialog.value) return [];
  return Array.from(dialog.value.querySelectorAll<HTMLElement>(focusableSelector)).filter(
    (element) => element.getAttribute('aria-hidden') !== 'true',
  );
}

function handleKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault();
    close();
    return;
  }

  if (event.key !== 'Tab') return;

  const elements = focusableElements();
  if (!elements.length) {
    event.preventDefault();
    dialog.value?.focus();
    return;
  }

  const first = elements[0]!;
  const last = elements[elements.length - 1]!;
  const active = document.activeElement;

  if (event.shiftKey && (active === first || !dialog.value?.contains(active))) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (active === last || !dialog.value?.contains(active))) {
    event.preventDefault();
    first.focus();
  }
}

onMounted(async () => {
  previouslyFocused = document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null;
  previousBodyOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', handleKeydown);

  await nextTick();
  const preferred =
    dialog.value?.querySelector<HTMLElement>('[autofocus]') ??
    dialog.value?.querySelector<HTMLElement>(
      'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])',
    ) ??
    closeButton.value;
  preferred?.focus();
});

onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleKeydown);
  document.body.style.overflow = previousBodyOverflow;
  previouslyFocused?.focus();
});
</script>

<template>
  <Teleport to="body">
    <div class="base-dialog-backdrop" @click.self="closeFromBackdrop">
      <section
        ref="dialog"
        class="base-dialog"
        :class="`base-dialog--${size}`"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        :aria-describedby="description ? descriptionId : undefined"
        tabindex="-1"
      >
        <header class="base-dialog__header">
          <div>
            <span v-if="eyebrow" class="base-dialog__eyebrow">{{ eyebrow }}</span>
            <h2 :id="titleId">{{ title }}</h2>
          </div>
          <button
            ref="closeButton"
            type="button"
            class="base-dialog__close"
            aria-label="Fermer la boîte de dialogue"
            :disabled="busy"
            @click="close"
          >
            <AppIcon name="close" :size="18" />
          </button>
        </header>

        <div class="base-dialog__body">
          <p v-if="description" :id="descriptionId" class="base-dialog__description">
            {{ description }}
          </p>
          <slot />
        </div>
      </section>
    </div>
  </Teleport>
</template>

<style scoped>
.base-dialog-backdrop {
  align-items: center;
  background: rgb(20 36 51 / 58%);
  display: flex;
  inset: 0;
  justify-content: center;
  padding: 1rem;
  position: fixed;
  z-index: 90;
}

.base-dialog {
  background: var(--color-surface);
  border: 1px solid var(--color-outline-strong);
  border-radius: var(--radius-lg);
  box-shadow: 0 1.5rem 4rem rgb(4 18 32 / 28%);
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  inline-size: min(40rem, 100%);
  max-block-size: calc(100dvh - 2rem);
  overflow: hidden;
}

.base-dialog--small {
  inline-size: min(32rem, 100%);
}

.base-dialog--large {
  inline-size: min(56rem, 100%);
}

.base-dialog--wide {
  inline-size: min(72rem, 100%);
}

.base-dialog__header {
  align-items: flex-start;
  border-block-end: 1px solid var(--color-outline);
  display: flex;
  gap: 1rem;
  justify-content: space-between;
  padding: 1.25rem 1.5rem;
}

.base-dialog__header h2 {
  font-size: 1.25rem;
  margin: 0.2rem 0 0;
}

.base-dialog__eyebrow {
  color: var(--color-secondary);
  display: block;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.base-dialog__close {
  align-items: center;
  background: var(--color-surface);
  border: 1px solid var(--color-outline);
  border-radius: var(--radius-md);
  color: var(--color-text);
  display: inline-flex;
  flex: none;
  justify-content: center;
  min-block-size: 44px;
  min-inline-size: 44px;
}

.base-dialog__close:hover:not(:disabled) {
  background: var(--color-surface-secondary);
}

.base-dialog__close:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.base-dialog__body {
  display: grid;
  gap: 1rem;
  min-block-size: 0;
  overflow: auto;
  padding: 1.25rem 1.5rem 1.5rem;
}

.base-dialog__description {
  color: var(--color-muted);
  margin: 0;
}

@media (max-width: 600px) {
  .base-dialog-backdrop {
    align-items: flex-end;
    padding: 0;
  }

  .base-dialog {
    border-end-end-radius: 0;
    border-end-start-radius: 0;
    inline-size: 100%;
    max-block-size: calc(100dvh - 0.75rem);
  }

  .base-dialog__header {
    padding: 1rem;
  }

  .base-dialog__body {
    padding: 1rem;
  }
}
</style>
