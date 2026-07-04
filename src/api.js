// Basis-Adresse des Backends. Wird beim Bauen (Build) aus der Environment
// Variable VITE_API_URL eingesetzt (siehe .env.example / Render Settings).
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

function getToken() {
  return localStorage.getItem('mb_token');
}

function setToken(token) {
  if (token) localStorage.setItem('mb_token', token);
  else localStorage.removeItem('mb_token');
}

function setUser(user) {
  if (user) localStorage.setItem('mb_user', JSON.stringify(user));
  else localStorage.removeItem('mb_user');
}

function getUser() {
  const raw = localStorage.getItem('mb_user');
  return raw ? JSON.parse(raw) : null;
}

async function request(path, { method = 'GET', body, isFormData = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (!isFormData && body) headers['Content-Type'] = 'application/json';

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: isFormData ? body : body ? JSON.stringify(body) : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    throw new Error((data && data.error) || `Fehler ${response.status}`);
  }
  return data;
}

export const api = {
  // --- Auth ---
  async login(email, password) {
    const data = await request('/auth/login', { method: 'POST', body: { email, password } });
    setToken(data.token);
    setUser(data.user);
    return data.user;
  },
  logout() {
    setToken(null);
    setUser(null);
  },
  getCurrentUser() {
    return getUser();
  },
  isLoggedIn() {
    return Boolean(getToken());
  },
  async createEmployee(email, password, name) {
    return request('/auth/employees', { method: 'POST', body: { email, password, name } });
  },
  async listEmployees() {
    return request('/auth/employees');
  },

  // --- Creators ---
  async listCreators() {
    return request('/creators');
  },
  async createCreator(name) {
    return request('/creators', { method: 'POST', body: { name } });
  },
  async deleteCreator(id) {
    return request(`/creators/${id}`, { method: 'DELETE' });
  },

  // --- Images ---
  async listImages(creatorId) {
    return request(`/creators/${creatorId}/images`);
  },
  async uploadImage(creatorId, file) {
    const formData = new FormData();
    formData.append('image', file);
    return request(`/creators/${creatorId}/images`, { method: 'POST', body: formData, isFormData: true });
  },

  // --- Reels ---
  async listReels(creatorId) {
    return request(`/reels/${creatorId}`);
  },
  async assignReel(creatorId, imageId) {
    return request(`/reels/${creatorId}/assign`, { method: 'POST', body: { imageId } });
  },
  async uploadFinishedReel(creatorId, reelId, file) {
    const formData = new FormData();
    formData.append('video', file);
    return request(`/reels/${creatorId}/${reelId}/upload`, { method: 'POST', body: formData, isFormData: true });
  },
  async deleteReel(creatorId, reelId) {
    return request(`/reels/${creatorId}/${reelId}`, { method: 'DELETE' });
  },
  async setDownloaded(creatorId, reelId, downloaded) {
    return request(`/reels/${creatorId}/${reelId}/downloaded`, { method: 'PATCH', body: { downloaded } });
  },
  async downloadReel(creatorId, reelId, filename) {
    const token = getToken();
    const response = await fetch(`${API_URL}/reels/${creatorId}/${reelId}/download`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) throw new Error('Download fehlgeschlagen.');
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || 'reel.mp4';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },

  // --- Bewegungs-Videos (Vorlagen fuer den manuellen Face-Swap) ---
  async listMotionVideos() {
    return request('/motion-videos');
  },
  async uploadMotionVideo(file, name, styleTag) {
    const formData = new FormData();
    formData.append('video', file);
    formData.append('name', name);
    formData.append('styleTag', styleTag);
    return request('/motion-videos', { method: 'POST', body: formData, isFormData: true });
  },
  async deleteMotionVideo(id) {
    return request(`/motion-videos/${id}`, { method: 'DELETE' });
  },

  // --- Trend-Rezepte ---
  async listTrends() {
    return request('/trends');
  },
  async refreshTrends() {
    return request('/trends/refresh', { method: 'POST' });
  },
};

export { API_URL };
