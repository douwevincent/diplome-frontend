import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import LoadingIndicator from '../src/LoadingIndicator.vue';

describe('LoadingIndicator', () => {
  it('exposes an accessible busy status with its progress description', () => {
    const wrapper = mount(LoadingIndicator, {
      props: {
        label: 'Génération en cours',
        description: 'Le téléchargement démarrera automatiquement.',
      },
    });

    const status = wrapper.get('[role="status"]');
    expect(status.attributes('aria-busy')).toBe('true');
    expect(status.attributes('aria-live')).toBe('polite');
    expect(status.text()).toContain('Génération en cours');
    expect(status.text()).toContain('Le téléchargement démarrera automatiquement.');
  });
});
