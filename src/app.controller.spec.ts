import { AppController } from './app.controller.js';

describe('AppController', () => {
  it('mengembalikan pesan welcome API SIPANTAS', () => {
    const controller = new AppController();
    expect(controller.getWelcome()).toBe('Welcome to API SIPANTAS');
  });
});
