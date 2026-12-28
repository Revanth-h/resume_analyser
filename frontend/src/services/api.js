import axios from "axios";

const API_BASE_URL = process.env.REACT_APP_API_URL || "http://localhost:8082/api";
const api = axios.create({ baseURL: API_BASE_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      // Flag session expiry so Login page can show the message
      sessionStorage.setItem("session_expired", "1");
      localStorage.clear();
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export const authApi = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  verify: (token) => api.get(`/auth/verify?token=${token}`),
};

export const resumeApi = {
  upload: (file) => {
    const form = new FormData();
    form.append("file", file);
    return api.post("/resumes/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  uploadWithGithub: (file, githubProfile) => {
    const form = new FormData();
    form.append("file", file);
    if (githubProfile) form.append("github_profile", githubProfile);
    return api.post("/resumes/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  history: () => api.get("/resumes/history"),
  analysis: (id) => api.get(`/resumes/${id}/analysis`),
  latestAiSuggestions: () => api.get("/resumes/latest/ai-suggestions"),
  reanalyze: (data) => api.post("/resumes/reanalyze", data),
  updateText: (id, rawText) => api.put(`/resumes/${id}/text`, { raw_text: rawText }),
  download: (id, format) => api.get(`/resumes/${id}/download/${format}`, { responseType: "blob" }),
  delete: (id) => api.delete(`/resumes/${id}`),
  geminiSuggestions: (id) => api.get(`/resumes/${id}/gemini-suggestions`),
  compare: (a, b) => api.post(`/resumes/compare`, { a, b }),
};




export const jobMatchApi = {
  analyze: (data) => {
    const form = new FormData();
    if (data.file) form.append("file", data.file);
    if (data.resumeId) form.append("resume_id", data.resumeId);
    form.append("job_description", data.jobDescription);
    if (data.jobTitle) form.append("job_title", data.jobTitle);
    return api.post("/job-match/analyze", form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  history: () => api.get("/job-match/history"),
  parseJd: (jobDescription) => api.post("/job-match/parse-jd", { job_description: jobDescription }),
};

export const geminiApi = {
  generateInterviewAnswer: (data) => api.post("/gemini/interview-answer", data),
};

export const adminApi = {

  users: () => api.get("/admin/users"),
  deleteUser: (id) => api.delete(`/admin/users/${id}`),
  analytics: () => api.get("/admin/analytics"),
};

export default api;
