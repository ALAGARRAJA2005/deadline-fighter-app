import AsyncStorage from '@react-native-async-storage/async-storage';
import { OverviewResponse, TaskItem, UserProfile } from '../types';

const TOKEN_KEY = '@df_auth_token';
export const API_BASE_URL = 'https://deadline-fighter-app.onrender.com';

let cachedToken: string | null = null;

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
  const token = await getAuthToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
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
      throw new Error('Server is waking up or unreachable. Please try again in a few seconds.');
    }
    throw err;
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
  password: string
): Promise<{ token: string; user: UserProfile }> {
  const data = await request<{ token: string; user: UserProfile }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password, seedDemoTasks: false }),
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
