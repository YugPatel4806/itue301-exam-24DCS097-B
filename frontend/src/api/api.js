const rawBase = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/+$/, '');
const API_BASE_URL = rawBase.endsWith('/api/v1') ? rawBase : `${rawBase}/api/v1`;

function getToken() {
  return (
    localStorage.getItem('medislot_token') ||
    localStorage.getItem('token') ||
    ''
  );
}

async function request(endpoint, options = {}) {
  const token = getToken();

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(
      data.message || data.error || `Request failed (${response.status})`
    );
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export const api = {
  login: (credentials) =>
    request('/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    }),

  register: (details) =>
    request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(details),
    }),

  getDoctors: () => request('/doctors'),

  toggleDoctorAvailability: (id) =>
    request(`/doctors/${id}`, {
      method: 'PATCH',
    }),

  getMyAppointments: () => request('/appointments/my'),

  getAllAppointments: () => request('/appointments'),

  createAppointment: (appointment) =>
    request('/appointments', {
      method: 'POST',
      body: JSON.stringify(appointment),
    }),

  cancelAppointment: (id) =>
    request(`/appointments/${id}/cancel`, {
      method: 'PATCH',
    }),

  advanceAppointmentStatus: (id, status) =>
    request(`/appointments/${id}/status`, {
      method: 'PATCH',
      body: status ? JSON.stringify({ status }) : undefined,
    }),
};

export default api;

export function getErrorMessage(error) {
  if (!error) return 'Something went wrong. Please try again.';
  if (typeof error === 'string') return error;
  return (
    error.message ||
    error.response?.data?.message ||
    error.data?.message ||
    'Something went wrong. Please try again.'
  );
}
