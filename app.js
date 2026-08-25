/**
 * GitHub Deploy Manager – Application Logic
 * Mobile-first SPA for iOS Chrome / Safari
 */

(() => {
  'use strict';

  // ---------- State ----------
  const state = {
    api: null,
    user: null,
    repos: [],
    filteredRepos: [],
    currentRepo: null,   // { owner, name, full_name, ... }
    currentTab: 'deployments',
    environments: [],
    deployments: [],
    workflows: [],
    loading: false
  };

  // ---------- DOM refs ----------
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => [...document.querySelectorAll(sel)];

  const els = {
    viewLogin: $('#view-login'),
    viewRepos: $('#view-repos'),
    viewRepo: $('#view-repo'),
    tokenInput: $('#token-input'),
    btnConnect: $('#btn-connect'),
    btnLogout: $('#btn-logout'),
    btnRefresh: $('#btn-refresh'),
    btnTheme: $('#btn-theme'),
    headerTitle: $('#header-title'),
    userAvatar: $('#user-avatar'),
    userName: $('#user-name'),
    userMeta: $('#user-meta'),
    repoSearch: $('#repo-search'),
    repoList: $('#repo-list'),
    rateLimit: $('#rate-limit'),
    btnBack: $('#btn-back'),
    repoTitle: $('#repo-title'),
    repoTabs: $('#repo-tabs'),
    tabContent: $('#tab-content'),
    modalDeploy: $('#modal-deploy'),
    modalWorkflow: $('#modal-workflow'),
    toast: $('#toast')
  };

  // ---------- Helpers ----------
  function showToast(msg, type = '') {
    els.toast.textContent = msg;
    els.toast.className = 'toast show' + (type ? ` ${type}` : '');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      els.toast.classList.remove('show');
    }, 3200);
  }

  function setLoading(on) {
    state.loading = on;
  }

  function formatDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    const now = new Date();
    const diff = (now - d) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined });
  }

  function statusClass(s) {
    if (!s) return 'status-inactive';
    const map = {
      success: 'status-success',
      failure: 'status-failure',
      error: 'status-error',
      pending: 'status-pending',
      queued: 'status-queued',
      in_progress: 'status-in_progress',
      inactive: 'status-inactive'
    };
    return map[s] || 'status-inactive';
  }

  function updateRateLimit() {
    if (!state.api) return;
    const info = state.api.getRateLimitInfo();
    if (info.remaining != null) {
      els.rateLimit.textContent = `API rate limit: ${info.remaining} / ${info.limit} remaining`;
    }
  }

  // ---------- Theme ----------
  function initTheme() {
    const saved = localStorage.getItem('ghdm-theme');
    if (saved) {
      document.documentElement.setAttribute('data-theme', saved);
    }
  }

  function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme');
    let next;
    if (current === 'dark') next = 'light';
    else if (current === 'light') next = 'dark';
    else next = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('ghdm-theme', next);
  }

  // ---------- Auth ----------
  function loadToken() {
    return localStorage.getItem('ghdm-token') || '';
  }

  function saveToken(token) {
    if (token) localStorage.setItem('ghdm-token', token);
    else localStorage.removeItem('ghdm-token');
  }

  async function connect(token) {
    if (!token || token.trim().length < 10) {
      showToast('Please enter a valid token', 'error');
      return;
    }
    token = token.trim();
    state.api = new GitHubAPI(token);

    els.btnConnect.disabled = true;
    els.btnConnect.textContent = 'Connecting…';

    try {
      const user = await state.api.getMe();
      state.user = user;
      saveToken(token);
      showToast(`Connected as ${user.login}`, 'success');
      await loadRepos();
      showView('repos');
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Authentication failed', 'error');
      state.api = null;
    } finally {
      els.btnConnect.disabled = false;
      els.btnConnect.textContent = 'Connect';
    }
  }

  function logout() {
    saveToken('');
    state.api = null;
    state.user = null;
    state.repos = [];
    state.currentRepo = null;
    showView('login');
    els.tokenInput.value = '';
    showToast('Logged out');
  }

  // ---------- Views ----------
  function showView(name) {
    els.viewLogin.classList.toggle('hidden', name !== 'login');
    els.viewRepos.classList.toggle('hidden', name !== 'repos');
    els.viewRepo.classList.toggle('hidden', name !== 'repo');

    els.btnLogout.classList.toggle('hidden', name === 'login');
    els.btnRefresh.classList.toggle('hidden', name === 'login');

    if (name === 'login') {
      els.headerTitle.textContent = 'Deploy Manager';
    } else if (name === 'repos') {
      els.headerTitle.textContent = 'Repositories';
      updateRateLimit();
    } else if (name === 'repo' && state.currentRepo) {
      els.headerTitle.textContent = state.currentRepo.name;
    }
  }

  // ---------- Repos ----------
  async function loadRepos() {
    if (!state.api) return;
    els.repoList.innerHTML = `<div class="state"><div class="spinner"></div>Loading repositories…</div>`;

    try {
      // Fetch up to 200 repos (2 pages)
      const page1 = await state.api.listRepos({ page: 1, per_page: 100 });
      let all = page1;
      if (page1.length === 100) {
        const page2 = await state.api.listRepos({ page: 2, per_page: 100 });
        all = all.concat(page2);
      }
      state.repos = all;
      state.filteredRepos = all;
      renderRepos();
      updateUserBar();
      updateRateLimit();
    } catch (err) {
      els.repoList.innerHTML = `<div class="state"><div class="icon">⚠️</div>${err.message}</div>`;
      showToast(err.message, 'error');
    }
  }

  function updateUserBar() {
    if (!state.user) return;
    els.userAvatar.src = state.user.avatar_url;
    els.userAvatar.alt = state.user.login;
    els.userName.textContent = state.user.name || state.user.login;
    els.userMeta.textContent = `@${state.user.login} · ${state.repos.length} repos`;
  }

  function renderRepos() {
    const q = (els.repoSearch.value || '').toLowerCase().trim();
    state.filteredRepos = q
      ? state.repos.filter(r =>
          r.name.toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q) ||
          r.full_name.toLowerCase().includes(q)
        )
      : state.repos;

    if (state.filteredRepos.length === 0) {
      els.repoList.innerHTML = `<div class="state"><div class="icon">📂</div>No repositories found</div>`;
      return;
    }

    els.repoList.innerHTML = state.filteredRepos.map(r => `
      <div class="repo-card" data-owner="${r.owner.login}" data-repo="${r.name}">
        <div class="title-row">
          <span class="name">${escapeHtml(r.name)}</span>
          <span class="badge ${r.private ? 'badge-private' : 'badge-public'}">${r.private ? 'Private' : 'Public'}</span>
        </div>
        <div class="meta">
          ${r.language ? `<span>${escapeHtml(r.language)}</span>` : ''}
          <span>Updated ${formatDate(r.updated_at)}</span>
          ${r.has_pages ? '<span>Pages</span>' : ''}
        </div>
      </div>
    `).join('');

    // Event delegation
    els.repoList.querySelectorAll('.repo-card').forEach(card => {
      card.addEventListener('click', () => {
        openRepo(card.dataset.owner, card.dataset.repo);
      });
    });
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, m => ({
      '&': '&', '<': '<', '>': '>', '"': '"', "'": '&#39;'
    })[m]);
  }

  // ---------- Repo Detail ----------
  async function openRepo(owner, name) {
    state.currentRepo = { owner, name, full_name: `${owner}/${name}` };
    els.repoTitle.textContent = state.currentRepo.full_name;
    state.currentTab = 'deployments';
    $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === 'deployments'));
    showView('repo');
    await loadTabContent();
  }

  async function loadTabContent() {
    if (!state.currentRepo) return;
    const { owner, name } = state.currentRepo;
    els.tabContent.innerHTML = `<div class="state"><div class="spinner"></div>Loading…</div>`;

    try {
      if (state.currentTab === 'deployments') {
        const deployments = await state.api.listDeployments(owner, name, { per_page: 30 });
        state.deployments = deployments;

        // Enrich with latest status (parallel, limited)
        const withStatus = await Promise.all(deployments.slice(0, 20).map(async (d) => {
          try {
            const statuses = await state.api.listDeploymentStatuses(owner, name, d.id, { per_page: 1 });
            d._latestStatus = statuses[0] || null;
          } catch {
            d._latestStatus = null;
          }
          return d;
        }));

        renderDeployments(withStatus);
      } else if (state.currentTab === 'environments') {
        const data = await state.api.listEnvironments(owner, name);
        state.environments = data.environments || [];
        renderEnvironments(state.environments);
      } else if (state.currentTab === 'workflows') {
        const data = await state.api.listWorkflows(owner, name);
        state.workflows = (data.workflows || []).filter(w => w.state === 'active');
        renderWorkflows(state.workflows);
      }
      updateRateLimit();
    } catch (err) {
      els.tabContent.innerHTML = `<div class="state"><div class="icon">⚠️</div>${escapeHtml(err.message)}</div>`;
      showToast(err.message, 'error');
    }
  }

  function renderDeployments(list) {
    if (!list.length) {
      els.tabContent.innerHTML = `
        <div class="state">
          <div class="icon">🚀</div>
          No deployments yet
          <div style="margin-top:16px">
            <button class="btn btn-primary btn-sm" id="btn-new-deploy">+ New Deployment</button>
          </div>
        </div>`;
      $('#btn-new-deploy')?.addEventListener('click', openDeployModal);
      return;
    }

    els.tabContent.innerHTML = `
      <div style="margin-bottom:12px">
        <button class="btn btn-primary btn-sm" id="btn-new-deploy">+ New Deployment</button>
      </div>
      ${list.map(d => {
        const st = d._latestStatus;
        const stateName = st?.state || 'unknown';
        return `
          <div class="item-card">
            <div class="row">
              <div>
                <div class="title">${escapeHtml(d.environment || '—')}</div>
                <div class="sub">
                  ${escapeHtml(d.ref)} · ${formatDate(d.created_at)}
                  ${d.creator ? ` · ${escapeHtml(d.creator.login)}` : ''}
                </div>
              </div>
              <span class="status ${statusClass(stateName)}">${escapeHtml(stateName)}</span>
            </div>
            ${d.description ? `<div class="sub" style="margin-top:4px">${escapeHtml(d.description)}</div>` : ''}
            ${st?.target_url ? `<div class="actions"><a class="btn btn-secondary btn-sm" href="${st.target_url}" target="_blank" rel="noopener">Open ↗</a></div>` : ''}
          </div>`;
      }).join('')}`;

    $('#btn-new-deploy')?.addEventListener('click', openDeployModal);
  }

  function renderEnvironments(list) {
    if (!list.length) {
      els.tabContent.innerHTML = `<div class="state"><div class="icon">🌍</div>No environments configured</div>`;
      return;
    }

    els.tabContent.innerHTML = list.map(e => `
      <div class="item-card">
        <div class="row">
          <div class="title">${escapeHtml(e.name)}</div>
        </div>
        <div class="sub">
          Created ${formatDate(e.created_at)}
          ${e.protection_rules?.length ? ` · ${e.protection_rules.length} protection rule(s)` : ''}
        </div>
      </div>
    `).join('');
  }

  function renderWorkflows(list) {
    if (!list.length) {
      els.tabContent.innerHTML = `<div class="state"><div class="icon">⚙️</div>No active workflows</div>`;
      return;
    }

    els.tabContent.innerHTML = list.map(w => `
      <div class="item-card">
        <div class="row">
          <div>
            <div class="title">${escapeHtml(w.name)}</div>
            <div class="sub">${escapeHtml(w.path)} · ${w.state}</div>
          </div>
        </div>
        <div class="actions">
          <button class="btn btn-secondary btn-sm btn-trigger-wf" data-id="${w.id}" data-name="${escapeHtml(w.name)}">
            Trigger Dispatch
          </button>
          <a class="btn btn-secondary btn-sm" href="${w.html_url}" target="_blank" rel="noopener">View on GitHub ↗</a>
        </div>
      </div>
    `).join('');

    $$('.btn-trigger-wf').forEach(btn => {
      btn.addEventListener('click', () => openWorkflowModal(btn.dataset.id, btn.dataset.name));
    });
  }

  // ---------- Modals ----------
  function openDeployModal() {
    // Populate datalist with known environments
    const dl = $('#env-list');
    dl.innerHTML = state.environments.map(e => `<option value="${escapeHtml(e.name)}">`).join('');
    $('#deploy-ref').value = 'main';
    $('#deploy-env').value = '';
    $('#deploy-desc').value = '';
    $('#deploy-payload').value = '';
    $('#deploy-auto-merge').checked = true;
    els.modalDeploy.classList.add('open');
  }

  function closeDeployModal() {
    els.modalDeploy.classList.remove('open');
  }

  async function submitDeploy() {
    const ref = $('#deploy-ref').value.trim();
    const environment = $('#deploy-env').value.trim();
    const description = $('#deploy-desc').value.trim();
    const payloadRaw = $('#deploy-payload').value.trim();
    const auto_merge = $('#deploy-auto-merge').checked;

    if (!ref) {
      showToast('Ref is required', 'error');
      return;
    }

    let payload = {};
    if (payloadRaw) {
      try {
        payload = JSON.parse(payloadRaw);
      } catch {
        showToast('Invalid JSON in payload', 'error');
        return;
      }
    }

    const body = {
      ref,
      auto_merge,
      required_contexts: [],
      description: description || undefined,
      environment: environment || undefined,
      payload
    };

    const btn = $('#modal-deploy-submit');
    btn.disabled = true;
    btn.textContent = 'Creating…';

    try {
      const { owner, name } = state.currentRepo;
      await state.api.createDeployment(owner, name, body);
      showToast('Deployment created', 'success');
      closeDeployModal();
      state.currentTab = 'deployments';
      $$('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === 'deployments'));
      await loadTabContent();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Create';
    }
  }

  function openWorkflowModal(id, name) {
    state._wfId = id;
    $('#workflow-name').textContent = name;
    $('#wf-ref').value = 'main';
    $('#wf-inputs').innerHTML = ''; // future: parse inputs from workflow file
    els.modalWorkflow.classList.add('open');
  }

  function closeWorkflowModal() {
    els.modalWorkflow.classList.remove('open');
  }

  async function submitWorkflow() {
    const ref = $('#wf-ref').value.trim();
    if (!ref) {
      showToast('Ref is required', 'error');
      return;
    }

    const btn = $('#modal-workflow-submit');
    btn.disabled = true;
    btn.textContent = 'Dispatching…';

    try {
      const { owner, name } = state.currentRepo;
      await state.api.triggerWorkflowDispatch(owner, name, state._wfId, { ref });
      showToast('Workflow dispatched successfully', 'success');
      closeWorkflowModal();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Dispatch';
    }
  }

  // ---------- Event wiring ----------
  function initEvents() {
    els.btnConnect.addEventListener('click', () => connect(els.tokenInput.value));
    els.tokenInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') connect(els.tokenInput.value);
    });

    els.btnLogout.addEventListener('click', logout);
    els.btnTheme.addEventListener('click', toggleTheme);

    els.btnRefresh.addEventListener('click', async () => {
      if (state.loading) return;
      if (state.currentRepo) {
        await loadTabContent();
      } else {
        await loadRepos();
      }
      showToast('Refreshed');
    });

    els.repoSearch.addEventListener('input', () => renderRepos());

    els.btnBack.addEventListener('click', () => {
      state.currentRepo = null;
      showView('repos');
    });

    // Tabs
    els.repoTabs.addEventListener('click', (e) => {
      const tab = e.target.closest('.tab');
      if (!tab) return;
      state.currentTab = tab.dataset.tab;
      $$('.tab').forEach(t => t.classList.toggle('active', t === tab));
      loadTabContent();
    });

    // Deploy modal
    $('#modal-deploy-close').addEventListener('click', closeDeployModal);
    $('#modal-deploy-cancel').addEventListener('click', closeDeployModal);
    $('#modal-deploy-submit').addEventListener('click', submitDeploy);
    els.modalDeploy.addEventListener('click', (e) => {
      if (e.target === els.modalDeploy) closeDeployModal();
    });

    // Workflow modal
    $('#modal-workflow-close').addEventListener('click', closeWorkflowModal);
    $('#modal-workflow-cancel').addEventListener('click', closeWorkflowModal);
    $('#modal-workflow-submit').addEventListener('click', submitWorkflow);
    els.modalWorkflow.addEventListener('click', (e) => {
      if (e.target === els.modalWorkflow) closeWorkflowModal();
    });
  }

  // ---------- Boot ----------
  function boot() {
    initTheme();
    initEvents();

    const token = loadToken();
    if (token) {
      els.tokenInput.value = token;
      connect(token);
    } else {
      showView('login');
    }
  }

  // Start
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
