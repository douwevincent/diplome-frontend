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
  border: 0;
  border-radius: 0.65rem;
  cursor: pointer;
  font: inherit;
  font-weight: 700;
  padding: 0.7rem 1rem;
  transition:
    transform 120ms ease,
    opacity 120ms ease;
}

.base-button:hover:not(:disabled) {
  transform: translateY(-1px);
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
  background: #e7eef6;
  color: #173f6b;
}

.base-button--danger {
  background: #a32832;
  color: white;
}

.base-button--ghost {
  background: transparent;
  color: #173f6b;
}
</style>
