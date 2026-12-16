import { describe, it, expect } from 'vitest';
import { createApp } from '../src/app';
import { defaultState } from '../src/state/store';

describe('createApp', () => {
  it('renders the screen it goes to', () => {
    const root = document.createElement('div');
    const app = createApp(root, defaultState(), {
      home: (r) => { r.append('hola'); },
      practice: () => {}, summary: () => {}, reto: () => {}, parents: () => {},
    });
    app.go('home');
    expect(root.querySelector('.screen-home')?.textContent).toBe('hola');
  });
});
