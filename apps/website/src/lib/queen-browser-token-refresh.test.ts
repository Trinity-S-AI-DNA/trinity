/**
 * Test for token refresh mechanism in the Queen board browser API calls.
 * This test verifies that when a 401 Unauthorized is received, the system
 * attempts to refresh the token and retries the request.
 */

import { describe, it, expect, beforeEach, vi } from 'vitest'
import { callBroker, refreshAppSession } from './queenBrowser'

// Mock window.sessionStorage
const mockStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
}

// Mock fetch
const mockFetch = vi.fn()
global.fetch = mockFetch

// Mock window
const mockWindow = {
  sessionStorage: mockStorage,
}
global.window = mockWindow as unknown as Window

beforeEach(() => {
  vi.clearAllMocks()
  mockStorage.clear()
  mockFetch.mockClear()
})

describe('callBroker with token refresh', () => {
  it('should return signin state when no token is available', async () => {
    const env = {
      fetch: mockFetch,
      token: () => null,
    }
    
    const result = await callBroker(env, 'read')
    expect(result.state).toBe('signin')
    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('should retry request after 401 and token refresh', async () => {
    // Initial token
    mockStorage.getItem.mockImplementation((key) => {
      if (key === 'trinity.app.session.access') return 'old-token'
      if (key === 'trinity.app.session.refresh') return 'refresh-token'
      return null
    })
    
    // First call returns 401
    const firstResponse = {
      ok: false,
      status: 401,
      json: async () => ({}),
    } as Response
    
    // Token refresh succeeds
    mockStorage.setItem.mockImplementation((key, value) => {
      if (key === 'trinity.app.session.access') {
        // Verify the new token is stored
        expect(value).toBe('new-token')
      }
    })
    
    // Second call succeeds
    const secondResponse = {
      ok: true,
      status: 200,
      json: async () => ({ 
        ok: true, 
        state: 'live', 
        sessionId: 'test-session',
        viewUrl: '/live/test-session',
        wheel: 'person',
      }),
    } as Response
    
    // Mock fetch to return 401 first, then success after token refresh
    mockFetch
      .mockResolvedValueOnce(firstResponse)
      .mockResolvedValueOnce(secondResponse)
    
    // Mock token refresh to succeed and set new token
    const env = {
      fetch: mockFetch,
      token: () => 'old-token',
    }
    
    vi.doMock('./queenBrowser', async (importOriginal) => {
      const mod = await importOriginal<typeof import('./queenBrowser')>()
      return {
        ...mod,
        refreshAppSession: vi.fn().mockResolvedValue(true),
      }
    })
    
    const { callBroker } = await import('./queenBrowser')
    
    const result = await callBroker(env, 'read')
    
    expect(result.state).toBe('live')
    expect(result.sessionId).toBe('test-session')
    expect(result.viewUrl).toBe('/live/test-session')
    expect(result.wheel).toBe('person')
    
    // Verify fetch was called twice (original + retry)
    expect(mockFetch).toHaveBeenCalledTimes(2)
    
    // Verify first call had the old token
    expect(mockFetch).toHaveBeenNthCalledWith(1, expect.any(String), {
      method: 'GET',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer old-token' },
    })
    
    // Verify second call had the new token (simulated)
    expect(mockFetch).toHaveBeenNthCalledWith(2, expect.any(String), {
      method: 'GET',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer new-token' },
    })
  })

  it('should return signin state if token refresh fails', async () => {
    // Initial token
    mockStorage.getItem.mockImplementation((key) => {
      if (key === 'trinity.app.session.access') return 'old-token'
      if (key === 'trinity.app.session.refresh') return 'refresh-token'
      return null
    })
    
    // First call returns 401
    const response = {
      ok: false,
      status: 401,
      json: async () => ({}),
    } as Response
    
    mockFetch.mockResolvedValueOnce(response)
    
    // Mock token refresh to fail
    const env = {
      fetch: mockFetch,
      token: () => 'old-token',
    }
    
    vi.doMock('./queenBrowser', async (importOriginal) => {
      const mod = await importOriginal<typeof import('./queenBrowser')>()
      return {
        ...mod,
        refreshAppSession: vi.fn().mockResolvedValue(false),
      }
    })
    
    const { callBroker } = await import('./queenBrowser')
    
    const result = await callBroker(env, 'read')
    
    expect(result.state).toBe('signin')
    
    // Verify fetch was called only once (no retry)
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  it('should return unavailable state for 503 errors', async () => {
    const response = {
      ok: false,
      status: 503,
      json: async () => ({}),
    } as Response
    
    mockFetch.mockResolvedValueOnce(response)
    
    const env = {
      fetch: mockFetch,
      token: () => 'test-token',
    }
    
    const result = await callBroker(env, 'read')
    
    expect(result.state).toBe('unavailable')
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  it('should throw error for other HTTP errors', async () => {
    const response = {
      ok: false,
      status: 500,
      json: async () => ({}),
    } as Response
    
    mockFetch.mockResolvedValueOnce(response)
    
    const env = {
      fetch: mockFetch,
      token: () => 'test-token',
    }
    
    await expect(callBroker(env, 'read')).rejects.toThrow('broker 500')
    expect(mockFetch).toHaveBeenCalledTimes(1)
  })
})

describe('refreshAppSession', () => {
  it('should return false if no refresh token is available', async () => {
    mockStorage.getItem.mockImplementation((key) => {
      if (key === 'trinity.app.session.access') return 'access-token'
      if (key === 'trinity.app.session.refresh') return null
      return null
    })
    
    const result = await refreshAppSession()
    expect(result).toBe(false)
  })

  it('should return false if refresh request fails', async () => {
    mockStorage.getItem.mockImplementation((key) => {
      if (key === 'trinity.app.session.access') return 'access-token'
      if (key === 'trinity.app.session.refresh') return 'refresh-token'
      return null
    })
    
    mockFetch.mockRejectedValueOnce(new Error('Network error'))
    
    const result = await refreshAppSession()
    expect(result).toBe(false)
  })

  it('should return false if refresh response is not ok', async () => {
    mockStorage.getItem.mockImplementation((key) => {
      if (key === 'trinity.app.session.access') return 'access-token'
      if (key === 'trinity.app.session.refresh') return 'refresh-token'
      return null
    })
    
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: async () => ({}),
    } as Response)
    
    const result = await refreshAppSession()
    expect(result).toBe(false)
  })

  it('should return true and update token if refresh succeeds', async () => {
    mockStorage.getItem.mockImplementation((key) => {
      if (key === 'trinity.app.session.access') return 'old-access-token'
      if (key === 'trinity.app.session.refresh') return 'refresh-token'
      return null
    })
    
    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        access_token: 'new-access-token',
        expires_at: Date.now() + 3600000,
      }),
    } as Response)
    
    const result = await refreshAppSession()
    expect(result).toBe(true)
    
    // Verify the new token is stored
    expect(mockStorage.setItem).toHaveBeenCalledWith('trinity.app.session.access', 'new-access-token')
    expect(mockStorage.setItem).toHaveBeenCalledWith('trinity.app.session.expires-at', expect.any(String))
  })
})