export interface OAuthAuthorizationParams {
  provider: 'google';
  state: string;
  codeChallenge: string;
}

export interface OAuthExchangeParams {
  provider: 'google';
  code: string;
  codeVerifier: string;
}

export interface OAuthUserProfile {
  provider: 'google';
  providerAccountId: string;
  email: string;
  emailVerified: boolean;
  displayName: string | null;
}

export interface IOAuthProviderClient {
  buildAuthorizationUrl(params: OAuthAuthorizationParams): string;
  exchangeCodeForProfile(params: OAuthExchangeParams): Promise<OAuthUserProfile>;
}

/**
 * Deterministic stub OAuth provider used when OAUTH_MOCK_ENABLED=true
 * (local development & CI tests without live Google credentials).
 */
export class MockOAuthProviderClient implements IOAuthProviderClient {
  public buildAuthorizationUrl(params: OAuthAuthorizationParams): string {
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.searchParams.set('client_id', 'mock-google-client-id');
    url.searchParams.set(
      'redirect_uri',
      process.env.GOOGLE_CALLBACK_URL ?? 'http://localhost:3001/api/auth/oauth/google/callback',
    );
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('state', params.state);
    url.searchParams.set('code_challenge', params.codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
    return url.toString();
  }

  public async exchangeCodeForProfile(params: OAuthExchangeParams): Promise<OAuthUserProfile> {
    if (!params.code || !params.codeVerifier) {
      throw new Error('Missing OAuth code or PKCE verifier');
    }
    return {
      provider: 'google',
      providerAccountId: `google-sub-${params.code}`,
      email: 'google.adventurer@magpies-hoard.test',
      emailVerified: true,
      displayName: 'Google Adventurer',
    };
  }
}

export class GoogleOAuthProviderClient implements IOAuthProviderClient {
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly callbackUrl: string;

  public constructor(clientId: string, clientSecret: string, callbackUrl: string) {
    this.clientId = clientId;
    this.clientSecret = clientSecret;
    this.callbackUrl = callbackUrl;
  }

  public buildAuthorizationUrl(params: OAuthAuthorizationParams): string {
    const url = new URL('https://accounts.google.com/o/oauth2/v2/auth');
    url.searchParams.set('client_id', this.clientId);
    url.searchParams.set('redirect_uri', this.callbackUrl);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', 'openid email profile');
    url.searchParams.set('state', params.state);
    url.searchParams.set('code_challenge', params.codeChallenge);
    url.searchParams.set('code_challenge_method', 'S256');
    return url.toString();
  }

  public async exchangeCodeForProfile(params: OAuthExchangeParams): Promise<OAuthUserProfile> {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        code: params.code,
        code_verifier: params.codeVerifier,
        grant_type: 'authorization_code',
        redirect_uri: this.callbackUrl,
      }),
    });

    if (!tokenResponse.ok) {
      throw new Error('Failed to exchange Google OAuth authorization code');
    }

    const tokens = (await tokenResponse.json()) as { access_token?: string };
    if (!tokens.access_token) {
      throw new Error('Google OAuth response did not include an access token');
    }

    const userInfoResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });

    if (!userInfoResponse.ok) {
      throw new Error('Failed to load Google OIDC user profile');
    }

    const profile = (await userInfoResponse.json()) as {
      sub: string;
      email: string;
      email_verified?: boolean;
      name?: string;
    };

    // Raw OAuth access/refresh tokens are intentionally discarded after profile verification.
    return {
      provider: 'google',
      providerAccountId: profile.sub,
      email: profile.email,
      emailVerified: Boolean(profile.email_verified),
      displayName: profile.name ?? null,
    };
  }
}
