import type { AuthResponse, UserDto } from '@magpies-hoard/domain';
import { ApiClient, type IApiClient } from './apiClient.js';

export interface IAuthModel {
  getMe(): Promise<UserDto | null>;
  register(email: string, password: string, displayName?: string): Promise<AuthResponse>;
  login(email: string, password: string): Promise<AuthResponse>;
  logout(): Promise<void>;
}

export class AuthModel implements IAuthModel {
  private readonly apiClient: IApiClient;

  public constructor(apiClient: IApiClient = new ApiClient()) {
    this.apiClient = apiClient;
  }

  public async getMe(): Promise<UserDto | null> {
    try {
      return await this.apiClient.get<UserDto>('/api/auth/me');
    } catch {
      return null;
    }
  }

  public async register(
    email: string,
    password: string,
    displayName?: string,
  ): Promise<AuthResponse> {
    return this.apiClient.post<AuthResponse>('/api/auth/register', {
      email,
      password,
      ...(displayName ? { displayName } : {}),
    });
  }

  public async login(email: string, password: string): Promise<AuthResponse> {
    return this.apiClient.post<AuthResponse>('/api/auth/login', { email, password });
  }

  public async logout(): Promise<void> {
    await this.apiClient.post<void>('/api/auth/logout');
  }
}
