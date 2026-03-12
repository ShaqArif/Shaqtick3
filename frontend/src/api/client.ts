const API = '/api';

export type Task = {
  id: number;
  title: string;
  details: string;
  priority: string;
  status: string;
  category: string;
  profile: string;
  due_date: string | null;
  completed: boolean;
  created_at: string;
  updated_at: string;
  comments?: { id: number; content: string; task_id: number; created_at: string }[];
};

export type TaskListItem = Omit<Task, 'comments'>;

export type Profile = 'Work' | 'Personal';

export type Note = {
  id: number;
  title: string;
  category: string;
  profile: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export type SearchHit = {
  type: 'task' | 'note' | 'date_note';
  id: number;
  title: string;
  snippet: string;
  updated_at?: string;
  note_date?: string;
};

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail?.msg || data.detail || res.statusText || 'Request failed');
  return data as T;
}

export const api = {
  tasks: {
    list: (params?: {
      status?: string;
      priority?: string;
      category?: string;
      profile?: string;
      hide_completed?: boolean;
      sort?: string;
      order?: string;
    }) => {
      const sp = new URLSearchParams();
      if (params?.status) sp.set('status', params.status);
      if (params?.priority) sp.set('priority', params.priority);
      if (params?.category) sp.set('category', params.category);
      if (params?.profile) sp.set('profile', params.profile);
      if (params?.hide_completed != null) sp.set('hide_completed', String(params.hide_completed));
      if (params?.sort) sp.set('sort', params.sort);
      if (params?.order) sp.set('order', params.order);
      const q = sp.toString();
      return request<TaskListItem[]>(`/tasks${q ? `?${q}` : ''}`);
    },
    get: (id: number) => request<Task>(`/tasks/${id}`),
    create: (body: {
      title: string;
      details?: string;
      priority?: string;
      status?: string;
      category?: string;
      profile?: string;
      due_date?: string | null;
    }) =>
      request<Task>(`/tasks`, { method: 'POST', body: JSON.stringify(body) }),
    update: (id: number, body: Partial<{ title: string; details: string; priority: string; status: string; category: string; profile: string; due_date: string | null; completed: boolean }>) =>
      request<Task>(`/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    delete: (id: number) => request<void>(`/tasks/${id}`, { method: 'DELETE' }),
    addComment: (taskId: number, content: string) =>
      request<{ id: number; content: string; task_id: number; created_at: string }>(`/tasks/${taskId}/comments`, { method: 'POST', body: JSON.stringify({ content }) }),
  },
  notes: {
    list: (params?: { profile?: string; category?: string }) => {
      const sp = new URLSearchParams();
      if (params?.profile) sp.set('profile', params.profile);
      if (params?.category) sp.set('category', params.category);
      const q = sp.toString();
      return request<Note[]>(`/notes${q ? `?${q}` : ''}`);
    },
    get: (id: number) => request<Note>(`/notes/${id}`),
    create: (body: { title: string; category?: string; profile?: string; content?: string }) =>
      request<Note>('/notes', { method: 'POST', body: JSON.stringify(body) }),
    update: (id: number, body: Partial<{ title: string; category: string; profile: string; content: string }>) =>
      request<Note>(`/notes/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    delete: (id: number) => request<void>(`/notes/${id}`, { method: 'DELETE' }),
  },
  dateNotes: {
    list: (params?: { from_date?: string; to_date?: string; profile?: string; category?: string }) => {
      const sp = new URLSearchParams();
      if (params?.from_date) sp.set('from_date', params.from_date);
      if (params?.to_date) sp.set('to_date', params.to_date);
      if (params?.profile) sp.set('profile', params.profile);
      if (params?.category) sp.set('category', params.category);
      const q = sp.toString();
      return request<{ id: number; note_date: string; note_id: number; created_at: string }[]>(`/date_notes${q ? `?${q}` : ''}`);
    },
    attach: (note_date: string, note_id: number) =>
      request<{ id: number; note_date: string; note_id: number; created_at: string }>('/date_notes', { method: 'POST', body: JSON.stringify({ note_date, note_id }) }),
    remove: (id: number) => request<void>(`/date_notes/${id}`, { method: 'DELETE' }),
  },
  search: (q: string, params?: { profile?: string }) => {
    const sp = new URLSearchParams();
    sp.set('q', q);
    if (params?.profile) sp.set('profile', params.profile);
    return request<SearchHit[]>(`/search?${sp.toString()}`);
  },
  categories: (params?: { profile?: string }) => {
    const sp = new URLSearchParams();
    if (params?.profile) sp.set('profile', params.profile);
    const q = sp.toString();
    return request<string[]>(`/categories${q ? `?${q}` : ''}`);
  },
};
