import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';

import PasswordInput from './PasswordInput.vue';

describe('PasswordInput', () => {
  it('tombol mata menampilkan lalu menyembunyikan isi, fokus tetap di isian', async () => {
    const wrapper = mount(PasswordInput, {
      props: { id: 'password', modelValue: 'rahasia123' },
      attachTo: document.body,
    });
    const input = wrapper.get('input');
    const toggle = wrapper.get('button');

    expect(input.attributes('type')).toBe('password');
    expect(toggle.attributes('aria-pressed')).toBe('false');
    expect(toggle.text()).toBe('Tampilkan password');
    expect(toggle.attributes('aria-label')).toBeUndefined();

    await toggle.trigger('click');
    await wrapper.vm.$nextTick();
    expect(input.attributes('type')).toBe('text');
    expect(toggle.attributes('aria-pressed')).toBe('true');
    expect(toggle.text()).toBe('Sembunyikan password');
    expect(document.activeElement).toBe(input.element);
    expect(input.element.selectionStart).toBe('rahasia123'.length);

    await toggle.trigger('click');
    expect(input.attributes('type')).toBe('password');
    wrapper.unmount();
  });

  it('atribut isian (autocomplete, required) diteruskan ke input, bukan ke pembungkus', () => {
    const wrapper = mount(PasswordInput, {
      props: { id: 'password' },
      attrs: { autocomplete: 'current-password', required: '' },
    });
    const input = wrapper.get('input');
    expect(input.attributes('autocomplete')).toBe('current-password');
    expect(input.attributes('required')).toBeDefined();
    expect(wrapper.get('.auth-pw').attributes('autocomplete')).toBeUndefined();
  });
});
