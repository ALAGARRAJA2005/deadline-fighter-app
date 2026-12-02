import AsyncStorage from '@react-native-async-storage/async-storage';
import { OverviewResponse, TaskItem, UserProfile } from '../types';

const TOKEN_KEY = '@df_auth_token';
const SERVER_URL_KEY = '@df_server_url';

// Default points to local LAN IP for instant PC testing; change in-app to your free Render URL after deploying!
export const DEFAULT_SERVER_URL = 'http://10.224.75.238:5000';

let cachedServerUrl: string | null = null;
let cachedToken: string | null = null;

export async function getServerUrl(): Promise<string> {
  if (cachedServerUrl) return cachedServerUrl;
  const stored = await AsyncStorage.getItem(SERVER_URL_KEY);
  cachedServerUrl = stored || DEFAULT_SERVER_URL;
  return cachedServerUrl;
}

export async function setServerUrl(url: string): Promise<string> {
  const cleaned = url.trim().replace(/\/+$/, '');
  cachedServerUrl = cleaned;
  await AsyncStorage.setItem(SERVER_URL_KEY, cleaned);
  return cleaned;
}

export async function getAuthToken(): Promise<string | null> {
  if (cachedToken) return cachedToken;
  cachedToken = await AsyncStorage.getItem(TOKEN_KEY);
  return cachedToken;
}

export async function setAuthToken(token: string | null): Promise<void> {
  cachedToken = token;
  if (token) {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } else {
    await AsyncStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const baseUrl = await getServerUrl();
  const token = await getAuthToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers,
      signal: controller.signal,
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || `Request failed (${response.status})`);
    }
    return data as T;
  } catch (err: any) {
    if (err.name === 'AbortError') {
      throw new Error(`Server timeout connecting to ${baseUrl}`);
    }
    throw err;
  } finally {
    clearTimeout(timeout);
  }
}

export async function checkServerHealth(urlOverride?: string): Promise<{ ok: boolean; dbState?: string; error?: string }> {
  const target = (urlOverride || (await getServerUrl())).trim().replace(/\/+$/, '');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(`${target}/health`, { signal: controller.signal });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: `HTTP ${res.status}` };
    return { ok: true, dbState: data.dbState };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Cannot reach server' };
  } finally {
    clearTimeout(timeout);
  }
}

export async function login(email: string, password: string): Promise<{ token: string; user: UserProfile }> {
  const data = await request<{ token: string; user: UserProfile }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  await setAuthToken(data.token);
  return data;
}

export async function register(
  name: string,
  email: string,
  password: string,
  seedDemoTasks = true
): Promise<{ token: string; user: UserProfile }> {
  const data = await request<{ token: string; user: UserProfile }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, seedDemoTasks }),
  });
  await setAuthToken(data.token);
  return data;
}

export async function loginDemo(): Promise<{ token: string; user: UserProfile }> {
  const data = await request<{ token: string; user: UserProfile }>('/api/auth/demo', {
    method: 'POST',
  });
  await setAuthToken(data.token);
  return data;
}

export async function fetchMe(): Promise<{ user: UserProfile }> {
  return request<{ user: UserProfile }>('/api/auth/me');
}

export async function updatePreferences(prefs: Partial<UserProfile>): Promise<{ user: UserProfile }> {
  return request<{ user: UserProfile }>('/api/auth/preferences', {
    method: 'PATCH',
    body: JSON.stringify(prefs),
  });
}

export async function fetchTasks(sort: 'due' | 'priority' = 'due'): Promise<{ tasks: TaskItem[] }> {
  return request<{ tasks: TaskItem[] }>(`/api/tasks?sort=${sort}`);
}

export async function createTask(payload: Partial<TaskItem>): Promise<{ task: TaskItem }> {
  return request<{ task: TaskItem }>('/api/tasks', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateTask(id: string, payload: Partial<TaskItem>): Promise<{ task: TaskItem }> {
  return request<{ task: TaskItem }>(`/api/tasks/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export async function toggleStudyBlock(
  taskId: string,
  blockId: string,
  completed: boolean
): Promise<{ task: TaskItem }> {
  return request<{ task: TaskItem }>(`/api/tasks/${taskId}/study-blocks/${blockId}`, {
    method: 'PATCH',
    body: JSON.stringify({ completed }),
  });
}

export async function deleteTask(id: string): Promise<{ deletedId: string }> {
  return request<{ deletedId: string }>(`/api/tasks/${id}`, {
    method: 'DELETE',
  });
}

export async function fetchOverview(): Promise<OverviewResponse> {
  return request<OverviewResponse>('/api/analytics/overview');
}

export async function applyRecommendedSchedule(): Promise<{ appliedCount: number; tasks: TaskItem[] }> {
  return request<{ appliedCount: number; tasks: TaskItem[] }>('/api/analytics/apply-schedule', {
    method: 'POST',
  });
}
