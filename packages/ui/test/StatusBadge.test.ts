import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import StatusBadge from '../src/StatusBadge.vue';

describe('StatusBadge', () => {
  it('renders a valid status with the success tone', () => {
    const wrapper = mount(StatusBadge, { props: { status: 'valid' } });
    expect(wrapper.text()).toBe('VALIDE');
    expect(wrapper.classes()).toContain('status-badge--success');
  });
});
