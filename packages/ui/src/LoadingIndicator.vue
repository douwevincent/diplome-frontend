<script setup lang="ts">
withDefaults(
  defineProps<{
    label: string;
    description?: string;
  }>(),
  {
    description: '',
  },
);
</script>

<template>
  <div class="loading-indicator" role="status" aria-live="polite" aria-busy="true">
    <span class="loading-indicator__spinner" aria-hidden="true" />
    <span class="loading-indicator__text">
      <strong>{{ label }}</strong>
      <span v-if="description">{{ description }}</span>
    </span>
    <span class="loading-indicator__track" aria-hidden="true">
      <span class="loading-indicator__bar" />
    </span>
  </div>
</template>

<style scoped>
.loading-indicator {
  align-items: center;
  background: var(--color-surface-secondary, #eaf0f4);
  border: 1px solid var(--color-outline-strong, #b8c8dc);
  border-inline-start: 4px solid var(--color-secondary, #174a78);
  border-radius: var(--radius-md, 10px);
  display: grid;
  gap: 0.7rem 0.85rem;
  grid-template-columns: auto minmax(0, 1fr);
  overflow: hidden;
  padding: 0.85rem 1rem;
}

.loading-indicator__spinner {
  animation: loading-indicator-spin 800ms linear infinite;
  border: 2px solid rgb(23 74 120 / 22%);
  border-radius: 50%;
  border-block-start-color: var(--color-secondary, #174a78);
  block-size: 22px;
  inline-size: 22px;
}

.loading-indicator__text {
  color: var(--color-text, #142433);
  display: grid;
  font-size: 0.8125rem;
  gap: 0.15rem;
  line-height: 1.4;
}

.loading-indicator__text > span {
  color: var(--color-muted, #56677a);
}

.loading-indicator__track {
  background: rgb(23 74 120 / 14%);
  border-radius: 999px;
  grid-column: 1 / -1;
  block-size: 4px;
  overflow: hidden;
  position: relative;
}

.loading-indicator__bar {
  animation: loading-indicator-progress 1.15s ease-in-out infinite;
  background: var(--color-secondary, #174a78);
  border-radius: inherit;
  inset-block: 0;
  position: absolute;
  inline-size: 38%;
}

@keyframes loading-indicator-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes loading-indicator-progress {
  from {
    inset-inline-start: -42%;
  }

  to {
    inset-inline-start: 104%;
  }
}

@media (prefers-reduced-motion: reduce) {
  .loading-indicator__spinner,
  .loading-indicator__bar {
    animation: none;
  }

  .loading-indicator__bar {
    inline-size: 100%;
    opacity: 0.45;
  }
}
</style>
