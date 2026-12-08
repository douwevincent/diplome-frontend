import { mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { nextTick } from 'vue';
import BaseDialog from '../src/BaseDialog.vue';

afterEach(() => {
  document.body.style.overflow = '';
});

describe('BaseDialog', () => {
  it('exposes an accessible modal and focuses its autofocus target', async () => {
    const wrapper = mount(BaseDialog, {
      props: {
        title: 'Créer un utilisateur',
        description: 'Renseignez les informations du compte.',
      },
      slots: {
        default: '<input autofocus aria-label="Nom" /><button type="button">Valider</button>',
      },
      global: {
        stubs: { Teleport: true },
      },
      attachTo: document.body,
    });

    await nextTick();

    expect(wrapper.get('[role="dialog"]').attributes('aria-modal')).toBe('true');
    expect(wrapper.get('[role="dialog"]').attributes('aria-labelledby')).toBeTruthy();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Nom');
    expect(document.body.style.overflow).toBe('hidden');

    wrapper.unmount();
    expect(document.body.style.overflow).toBe('');
  });

  it('closes on Escape unless the dialog is busy', async () => {
    const wrapper = mount(BaseDialog, {
      props: { title: 'Confirmer', busy: true },
      global: {
        stubs: { Teleport: true },
      },
      attachTo: document.body,
    });

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(wrapper.emitted('close')).toBeUndefined();

    await wrapper.setProps({ busy: false });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(wrapper.emitted('close')).toHaveLength(1);

    wrapper.unmount();
  });
});
