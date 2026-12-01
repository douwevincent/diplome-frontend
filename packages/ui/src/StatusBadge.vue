<script setup lang="ts">
import { computed } from 'vue';

const props = defineProps<{
  status: string;
}>();

const normalized = computed(() => props.status.toUpperCase());
const tone = computed(() => {
  if (['VALID'].includes(normalized.value)) return 'success';
  if (['REVOKED', 'REPLACED', 'INVALID_SIGNATURE', 'REGISTRY_MISMATCH'].includes(normalized.value)) {
    return 'danger';
  }
  if (['UNKNOWN_KEY', 'NOT_FOUND', 'STALE_REGISTRY'].includes(normalized.value)) return 'warning';
  return 'neutral';
});
</script>

<template>
  <span :class="['status-badge', `status-badge--${tone}`]">{{ normalized }}</span>
</template>

<style scoped>
.status-badge {
  border-radius: 999px;
  display: inline-flex;
  font-size: 0.75rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  padding: 0.28rem 0.65rem;
}

.status-badge--success {
  background: #d9f5e5;
  color: #17643a;
}

.status-badge--danger {
  background: #fbe1e3;
  color: #8b1e2a;
}

.status-badge--warning {
  background: #fff0cc;
  color: #7a5100;
}

.status-badge--neutral {
  background: #e8edf3;
  color: #445164;
}
</style>
