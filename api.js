/**
 * GitHub REST API v3 client (browser-friendly)
 * Uses Personal Access Token for authentication.
 * Designed for rate-limit awareness and clean error handling.
 */

const API_BASE = 'https://api.github.com';

class GitHubAPI {
  constructor(token) {
    this.token = token;
    this.rateLimit = { remaining: null, limit: null, reset: null };
  }

  setToken(token) {
    this.token = token;
  }

  async request(path, options = {}) {
    const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
    const headers = {
      'Accept': 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(this.token ? { 'Authorization': `Bearer ${this.token}` } : {}),
      ...(options.headers || {})
    };

    const res = await fetch(url, {
      ...options,
      headers
    });

    // Capture rate limit headers
    this.rateLimit.remaining = res.headers.get('x-ratelimit-remaining');
    this.rateLimit.limit = res.headers.get('x-ratelimit-limit');
    this.rateLimit.reset = res.headers.get('x-ratelimit-reset');

    if (!res.ok) {
      let message = `GitHub API ${res.status}`;
      try {
        const body = await res.json();
        message = body.message || message;
        if (body.errors) {
          message += ': ' + body.errors.map(e => e.message || JSON.stringify(e)).join('; ');
        }
      } catch (_) {}
      const err = new Error(message);
      err.status = res.status;
      throw err;
    }

    // 204 No Content
    if (res.status === 204) return null;

    return res.json();
  }

  // ---- User & Repos ----
  getMe() {
    return this.request('/user');
  }

  listRepos({ page = 1, per_page = 100, sort = 'updated', direction = 'desc', type = 'all' } = {}) {
    const params = new URLSearchParams({ page, per_page, sort, direction, type });
    return this.request(`/user/repos?${params}`);
  }

  getRepo(owner, repo) {
    return this.request(`/repos/${owner}/${repo}`);
  }

  // ---- Deployments ----
  listDeployments(owner, repo, { page = 1, per_page = 30, environment, sha, ref, task } = {}) {
    const params = new URLSearchParams({ page, per_page });
    if (environment) params.set('environment', environment);
    if (sha) params.set('sha', sha);
    if (ref) params.set('ref', ref);
    if (task) params.set('task', task);
    return this.request(`/repos/${owner}/${repo}/deployments?${params}`);
  }

  getDeployment(owner, repo, deployment_id) {
    return this.request(`/repos/${owner}/${repo}/deployments/${deployment_id}`);
  }

  createDeployment(owner, repo, payload) {
    // payload: { ref, task?, auto_merge?, required_contexts?, payload?, environment?, description?, transient_environment?, production_environment? }
    return this.request(`/repos/${owner}/${repo}/deployments`, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json' }
    });
  }

  listDeploymentStatuses(owner, repo, deployment_id, { page = 1, per_page = 30 } = {}) {
    const params = new URLSearchParams({ page, per_page });
    return this.request(`/repos/${owner}/${repo}/deployments/${deployment_id}/statuses?${params}`);
  }

  createDeploymentStatus(owner, repo, deployment_id, payload) {
    // payload: { state, target_url?, description?, environment?, environment_url?, auto_inactive? }
    return this.request(`/repos/${owner}/${repo}/deployments/${deployment_id}/statuses`, {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // ---- Environments ----
  listEnvironments(owner, repo) {
    return this.request(`/repos/${owner}/${repo}/environments`);
  }

  getEnvironment(owner, repo, environment_name) {
    return this.request(`/repos/${owner}/${repo}/environments/${encodeURIComponent(environment_name)}`);
  }

  // ---- Actions / Workflows ----
  listWorkflows(owner, repo, { page = 1, per_page = 100 } = {}) {
    const params = new URLSearchParams({ page, per_page });
    return this.request(`/repos/${owner}/${repo}/actions/workflows?${params}`);
  }

  getWorkflow(owner, repo, workflow_id) {
    return this.request(`/repos/${owner}/${repo}/actions/workflows/${workflow_id}`);
  }

  triggerWorkflowDispatch(owner, repo, workflow_id, { ref, inputs = {} } = {}) {
    return this.request(`/repos/${owner}/${repo}/actions/workflows/${workflow_id}/dispatches`, {
      method: 'POST',
      body: JSON.stringify({ ref, inputs }),
      headers: { 'Content-Type': 'application/json' }
    });
  }

  listWorkflowRuns(owner, repo, { page = 1, per_page = 20, workflow_id, status, branch, event } = {}) {
    const params = new URLSearchParams({ page, per_page });
    if (status) params.set('status', status);
    if (branch) params.set('branch', branch);
    if (event) params.set('event', event);
    const base = workflow_id
      ? `/repos/${owner}/${repo}/actions/workflows/${workflow_id}/runs`
      : `/repos/${owner}/${repo}/actions/runs`;
    return this.request(`${base}?${params}`);
  }

  // ---- Branches / Refs (helpers) ----
  listBranches(owner, repo, { page = 1, per_page = 100 } = {}) {
    const params = new URLSearchParams({ page, per_page });
    return this.request(`/repos/${owner}/${repo}/branches?${params}`);
  }

  listTags(owner, repo, { page = 1, per_page = 100 } = {}) {
    const params = new URLSearchParams({ page, per_page });
    return this.request(`/repos/${owner}/${repo}/tags?${params}`);
  }

  // Rate limit helper
  getRateLimitInfo() {
    return { ...this.rateLimit };
  }
}

// Singleton for the app
window.GitHubAPI = GitHubAPI;
