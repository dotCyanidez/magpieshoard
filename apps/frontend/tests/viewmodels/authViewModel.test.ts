import { describe, expect, it, vi } from 'vitest';
import type { IAuthModel } from '../../src/models/authModel.js';
import { AuthViewModel } from '../../src/viewmodels/authViewModel.js';

const MOCK_USER = {
  id: '11111111-2222-3333-4444-555555555555',
  email: 'adventurer@magpies-hoard.test',
  displayName: 'Kestrel',
  linkedProviders: [] as string[],
  createdAt: '2026-12-11T12:00:00.000Z',
};

function createMockAuthModel(overrides: Partial<IAuthModel> = {}): IAuthModel {
  return {
    getMe: vi.fn().mockResolvedValue(null),
    register: vi.fn().mockResolvedValue({ user: MOCK_USER, token: 'mock-jwt-token' }),
    login: vi.fn().mockResolvedValue({ user: MOCK_USER, token: 'mock-jwt-token' }),
    logout: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('AuthViewModel (MVVM + SOLID DIP)', () => {
  it('initialize() loads the current user via authModel.getMe() and sets user when authenticated', async () => {
    const authModel = createMockAuthModel({
      getMe: vi.fn().mockResolvedValue(MOCK_USER),
    });
    const vm = new AuthViewModel(authModel);

    await vm.initialize();

    expect(authModel.getMe).toHaveBeenCalledTimes(1);
    expect(vm.user).toEqual(MOCK_USER);
  });

  it('initialize() sets user to null when unauthenticated', async () => {
    const authModel = createMockAuthModel({
      getMe: vi.fn().mockResolvedValue(null),
    });
    const vm = new AuthViewModel(authModel);

    await vm.initialize();

    expect(authModel.getMe).toHaveBeenCalledTimes(1);
    expect(vm.user).toBeNull();
  });

  it('register(email, password, displayName) sets user, clears error, and closes the modal', async () => {
    const authModel = createMockAuthModel({
      login: vi.fn().mockRejectedValue(new Error('Invalid credentials')),
      register: vi.fn().mockResolvedValue({ user: MOCK_USER, token: 'reg-token' }),
    });
    const vm = new AuthViewModel(authModel);

    vm.openModal();
    expect(vm.isModalOpen).toBe(true);

    // Seed an error first to confirm register() clears it on success
    await vm.login('wrong@magpies-hoard.test', 'bad-password');
    expect(vm.error).toBeTruthy();

    await vm.register(MOCK_USER.email, 'HoardPassword123!', 'Kestrel');

    expect(authModel.register).toHaveBeenCalledWith(
      MOCK_USER.email,
      'HoardPassword123!',
      'Kestrel',
    );
    expect(vm.user).toEqual(MOCK_USER);
    expect(vm.error).toBeNull();
    expect(vm.isModalOpen).toBe(false);
  });

  it('login(email, password) sets user on success and sets error message on rejection without crashing', async () => {
    const failingModel = createMockAuthModel({
      login: vi.fn().mockRejectedValue(new Error('Invalid email or password')),
    });
    const failVm = new AuthViewModel(failingModel);

    await expect(failVm.login('bad@magpies-hoard.test', 'wrong')).resolves.not.toThrow();
    expect(failVm.user).toBeNull();
    expect(failVm.error).toContain('Invalid email or password');

    const succeedingModel = createMockAuthModel({
      login: vi.fn().mockResolvedValue({ user: MOCK_USER, token: 'login-token' }),
    });
    const okVm = new AuthViewModel(succeedingModel);

    await okVm.login(MOCK_USER.email, 'HoardPassword123!');
    expect(succeedingModel.login).toHaveBeenCalledWith(MOCK_USER.email, 'HoardPassword123!');
    expect(okVm.user).toEqual(MOCK_USER);
    expect(okVm.error).toBeNull();
  });

  it('logout() calls authModel.logout() and sets user to null', async () => {
    const authModel = createMockAuthModel({
      getMe: vi.fn().mockResolvedValue(MOCK_USER),
      logout: vi.fn().mockResolvedValue(undefined),
    });
    const vm = new AuthViewModel(authModel);

    await vm.initialize();
    expect(vm.user).toEqual(MOCK_USER);

    await vm.logout();

    expect(authModel.logout).toHaveBeenCalledTimes(1);
    expect(vm.user).toBeNull();
  });

  it('getGoogleOAuthUrl(returnTo) returns /api/auth/oauth/google with properly URL-encoded returnTo', () => {
    const vm = new AuthViewModel(createMockAuthModel());

    expect(vm.getGoogleOAuthUrl('/characters')).toBe(
      `/api/auth/oauth/google?returnTo=${encodeURIComponent('/characters')}`,
    );
    expect(vm.getGoogleOAuthUrl('/builder/summary?draft=1&step=6')).toBe(
      `/api/auth/oauth/google?returnTo=${encodeURIComponent('/builder/summary?draft=1&step=6')}`,
    );
  });
});
