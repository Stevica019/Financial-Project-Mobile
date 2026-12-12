import {
  ApiError,
  buildUrl,
  errorFromResponse,
  request,
  REQUEST_TIMEOUT_MS,
  setAuthToken,
  setUnauthorizedHandler,
  TIMEOUT_MESSAGE,
} from '../api';
import { parseRowErrorKey } from '../csv';
import { passwordError, utf8Length } from '../validation';

describe('errorFromResponse', () => {
  it('keeps field errors from a 422 answer', () => {
    const error = errorFromResponse(422, {
      message: 'The given data was invalid.',
      errors: { amount: ['Amount must be greater than zero.'] },
    });
    expect(error.status).toBe(422);
    expect(error.field('amount')).toBe('Amount must be greater than zero.');
    expect(error.message).toBe('Amount must be greater than zero.');
  });

  it('explains rate limiting with the wait time', () => {
    expect(errorFromResponse(429, { message: 'Too Many Attempts.' }, '42').message).toBe(
      'Too many attempts. Please wait 42 seconds and try again.',
    );
  });

  it('hides server exception details', () => {
    expect(errorFromResponse(500, { message: 'SQLSTATE[HY000]: …' }).message).toBe(
      'The server ran into a problem. Please try again.',
    );
  });
});

describe('buildUrl', () => {
  it('drops empty filters and encodes values', () => {
    const url = buildUrl('/transactions', { search: '50% off', account_id: null, amount_min: '', page: 2, template: true });
    expect(url).toMatch(/\/api\/transactions\?search=50%25%20off&page=2&template=1$/);
  });
});

describe('request', () => {
  const originalFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = originalFetch;
    setAuthToken(null);
    setUnauthorizedHandler(null);
  });

  it('sends the bearer token and signs out on 401', async () => {
    const onUnauthorized = jest.fn();
    setAuthToken('abc');
    setUnauthorizedHandler(onUnauthorized);
    const fetchMock = jest.fn().mockResolvedValue(
      new Response(JSON.stringify({ message: 'Unauthenticated.' }), { status: 401 }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(request('GET', '/settings')).rejects.toBeInstanceOf(ApiError);
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer abc');
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('reports connection problems as status 0', async () => {
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('Network request failed')) as unknown as typeof fetch;
    await expect(request('GET', '/settings')).rejects.toMatchObject({ status: 0, timedOut: false });
  });

  it('gives up on a silent server after the timeout and says so', async () => {
    jest.useFakeTimers();
    try {
      // Never answers; rejects only when the request is aborted.
      globalThis.fetch = jest.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) => {
            init.signal?.addEventListener('abort', () => reject(new Error('Aborted')));
          }),
      ) as unknown as typeof fetch;

      const assertion = expect(request('GET', '/settings')).rejects.toMatchObject({
        status: 0,
        timedOut: true,
        message: TIMEOUT_MESSAGE,
      });
      jest.advanceTimersByTime(REQUEST_TIMEOUT_MS - 1);
      expect(globalThis.fetch).toHaveBeenCalledTimes(1);
      jest.advanceTimersByTime(1);
      await assertion;
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('helpers', () => {
  it('parses CSV row error keys', () => {
    expect(parseRowErrorKey('row_5.amount')).toEqual({ row: 5, field: 'amount' });
    expect(parseRowErrorKey('file')).toEqual({ row: null, field: 'file' });
  });

  it('checks passwords by characters and UTF-8 bytes', () => {
    expect(passwordError('short')).not.toBeNull();
    expect(passwordError('long enough pw')).toBeNull();
    expect(utf8Length('đ'.repeat(36))).toBe(72);
    expect(passwordError('đ'.repeat(37))).toBe('The password must not exceed 72 bytes.');
  });
});
