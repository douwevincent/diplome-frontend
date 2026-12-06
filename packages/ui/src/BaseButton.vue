<script setup lang="ts">
withDefaults(
  defineProps<{
    type?: 'button' | 'submit';
    variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
    disabled?: boolean;
  }>(),
  {
    type: 'button',
    variant: 'primary',
    disabled: false,
  },
);
</script>

<template>
  <button :type="type" :class="['base-button', `base-button--${variant}`]" :disabled="disabled">
    <slot />
  </button>
</template>

<style scoped>
.base-button {
  align-items: center;
  border: 1px solid transparent;
  border-radius: 10px;
  cursor: pointer;
  display: inline-flex;
  font: inherit;
  font-size: 0.875rem;
  font-weight: 600;
  gap: 0.5rem;
  justify-content: center;
  min-block-size: 44px;
  padding: 0.65rem 1rem;
  text-align: center;
  transition:
    background-color 120ms ease-out,
    border-color 120ms ease-out,
    color 120ms ease-out,
    opacity 120ms ease-out;
}

.base-button:hover:not(:disabled) {
  background: var(--color-secondary);
}

.base-button:disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.base-button--primary {
  background: var(--color-primary, #173f6b);
  color: white;
}

.base-button--secondary {
  background: var(--color-surface, #fff);
  border-color: var(--color-outline-strong, #b8c8dc);
  color: var(--color-text, #142433);
}

.base-button--secondary:hover:not(:disabled) {
  background: var(--color-surface-secondary, #eaf0f4);
}

.base-button--danger {
  background: var(--color-error, #b4232d);
  color: white;
}

.base-button--ghost {
  background: transparent;
  color: var(--color-secondary, #174a78);
}

.base-button--ghost:hover:not(:disabled) {
  background: var(--color-surface-secondary, #eaf0f4);
}

@media (pointer: coarse) {
  .base-button {
    min-block-size: 48px;
  }
}
</style>
