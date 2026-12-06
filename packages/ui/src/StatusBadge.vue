<script setup lang="ts">
import { computed } from 'vue';
import AppIcon from './AppIcon.vue';
import type { AppIconName } from './AppIcon.vue';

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
const label = computed(() => {
  const labels: Record<string, string> = {
    VALID: 'VALIDE',
    REVOKED: 'RÉVOQUÉ',
    REPLACED: 'REMPLACÉ',
    INVALID_SIGNATURE: 'SIGNATURE INVALIDE',
    REGISTRY_MISMATCH: 'REGISTRE INCOHÉRENT',
    UNKNOWN_KEY: 'CLÉ INCONNUE',
    NOT_FOUND: 'INTROUVABLE',
    STALE_REGISTRY: 'REGISTRE ANCIEN',
    UNSUPPORTED_VERSION: 'VERSION NON PRISE EN CHARGE',
  };
  return labels[normalized.value] ?? normalized.value;
});
const icon = computed<AppIconName>(() => {
  if (tone.value === 'success') return 'check';
  if (tone.value === 'danger') return 'x';
  if (tone.value === 'warning') return 'alert';
  return 'clock';
});
</script>

<template>
  <span :class="['status-badge', `status-badge--${tone}`]">
    <AppIcon :name="icon" :size="14" :stroke-width="2" />
    <span>{{ label }}</span>
  </span>
</template>

<style scoped>
.status-badge {
  align-items: center;
  border-radius: 999px;
  display: inline-flex;
  font-size: 0.75rem;
  font-weight: 600;
  gap: 0.3rem;
  letter-spacing: 0.02em;
  line-height: 1.35;
  padding: 0.22rem 0.55rem;
  white-space: nowrap;
}

.status-badge--success {
  background: #f2fffc;
  color: #0b625b;
}

.status-badge--danger {
  background: #ffedeb;
  color: #8f151e;
}

.status-badge--warning {
  background: #ffeeda;
  color: #76500e;
}

.status-badge--neutral {
  background: #eaf0f4;
  color: #44586d;
}
</style>
