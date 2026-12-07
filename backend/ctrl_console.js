/**
 * Protected Oversight Console Bundle
 * Served exclusively after authenticated privilege + TOTP session verification.
 */
(function () {
  const esc = (v) => (window.CZSanitize ? window.CZSanitize.escapeHtml(v) : String(v == null ? '' : v));
  const safeUrl = (u) => (window.CZSanitize ? window.CZSanitize.safeUrl(u, '#') : '#');
  const API_BASE = window.API_BASE || '';

  const state = {
    csrfToken: window.__CZ_CTRL_CSRF || '',
    activeTab: 'overview',
    overview: null,
    requests: [],
    posts: [],
    customers: [],
    dealers: [],
    securityLogs: [],
    auditLogs: [],
    filters: { reqQ: '', postQ: '', userQ: '', userType: 'dealers' }
  };

  async function ctrlFetch(path, options = {}) {
    const headers = Object.assign({}, options.headers || {});
    if (options.method && options.method !== 'GET') {
      headers['X-CSRF-Token'] = state.csrfToken;
      if (!headers['Content-Type']) headers['Content-Type'] = 'application/json';
    }
    const res = await fetch(`${API_BASE}${path}`, Object.assign({ credentials: 'same-origin' }, options, { headers }));
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  function showNotice(msg, isError = false) {
    const box = document.getElementById('ctrl-notice');
    if (!box) return;
    box.style.display = 'block';
    box.textContent = msg;
    box.style.background = isError ? '#FEF2F2' : '#ECFDF5';
    box.style.color = isError ? '#991B1B' : '#065F46';
    box.style.borderColor = isError ? '#FECACA' : '#A7F3D0';
    setTimeout(() => { if (box) box.style.display = 'none'; }, 4000);
  }

  async function loadAllData() {
    const [ov, reqs, posts, users, sec, aud] = await Promise.all([
      ctrlFetch('/api/_ctrl/overview'),
      ctrlFetch(`/api/_ctrl/requests?q=${encodeURIComponent(state.filters.reqQ)}`),
      ctrlFetch(`/api/_ctrl/posts?q=${encodeURIComponent(state.filters.postQ)}`),
      ctrlFetch(`/api/_ctrl/users?q=${encodeURIComponent(state.filters.userQ)}`),
      ctrlFetch('/api/_ctrl/security-logs'),
      ctrlFetch('/api/_ctrl/audit-logs')
    ]);
    state.overview = ov;
    state.requests = reqs.requests || [];
    state.posts = posts.posts || [];
    state.customers = users.customers || [];
    state.dealers = users.dealers || [];
    state.securityLogs = sec.logs || [];
    state.auditLogs = aud.logs || [];
  }

  function renderBentoOverview() {
    const o = state.overview || {};
    const sec = o.security || {};
    const timeline = (o.signups_timeline || []).map((d) =>
      `<div style="display:flex;justify-content:space-between;padding:4px 0;border-bottom:1px solid #F1F5F9;font-size:0.78rem;">
        <span>${esc(d.day)}</span><strong>${Number(d.count || 0)}</strong>
      </div>`
    ).join('') || '<div style="color:#64748B;font-size:0.8rem;">No recent signups</div>';

    return `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px;margin-bottom:20px;">
        <div class="stat-box-card"><div class="stat-box-num">${Number(o.total_customers || 0)}</div><div class="stat-box-label">Total Customers</div></div>
        <div class="stat-box-card"><div class="stat-box-num">${Number(o.dealers_approved || 0)} / ${Number(o.dealers_pending || 0)} / ${Number(o.dealers_premium || 0)}</div><div class="stat-box-label">Dealers (Approved / Pending / Premium)</div></div>
        <div class="stat-box-card"><div class="stat-box-num">${Number(o.total_posts || 0)}</div><div class="stat-box-label">Vehicle Posts</div></div>
        <div class="stat-box-card"><div class="stat-box-num">${Number(o.total_enquiries || 0)}</div><div class="stat-box-label">Buyer Enquiries</div></div>
        <div class="stat-box-card"><div class="stat-box-num">${Number(o.total_chats || 0)}</div><div class="stat-box-label">Chat Messages</div></div>
        <div class="stat-box-card"><div class="stat-box-num">${Number(o.total_inspections || 0)} (avg ${Number(o.avg_inspection_score || 0)})</div><div class="stat-box-label">Inspections Verified</div></div>
        <div class="stat-box-card"><div class="stat-box-num">₹${Number(o.revenue_inr || 0).toLocaleString('en-IN')}</div><div class="stat-box-label">Verified Revenue</div></div>
        <div class="stat-box-card" style="border-color:#FECACA;background:#FFFBFB;"><div class="stat-box-num" style="color:#B91C1C;">${Number(sec.total_events || 0)} (${Number(sec.decoy_hits || 0)} decoy / ${Number(sec.blocked_profiles || 0)} blocked)</div><div class="stat-box-label">Security Log Summary</div></div>
      </div>
      <div class="add-car-card" style="padding:18px;">
        <div class="form-section-title" style="margin-top:0;">Signups Over Time</div>
        ${timeline}
      </div>
    `;
  }

  function renderRequestsTab() {
    return `
      <div class="add-car-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
          <h3 style="margin:0;color:#163459;">Dealership Access Requests</h3>
          <input type="text" id="ctrl-search-req" class="form-input" style="max-width:260px;" placeholder="Search business, city, phone..." value="${esc(state.filters.reqQ)}" />
        </div>
        ${state.requests.length === 0 ? '<p style="color:#64748B;">No requests found.</p>' : state.requests.map((r) => `
          <div style="border:1px solid #E2E8F0;border-radius:12px;padding:14px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
            <div>
              <strong>${esc(r.showroom_name)}</strong> (${esc(r.id)}) — <span style="color:#475569;">${esc(r.city)} • ${esc(r.status)}</span>
              <div style="font-size:0.8rem;color:#64748B;">Owner: ${esc(r.owner_name)} • ${esc(r.phone)} • ${esc(r.email)} • License/GST: ${esc(r.gst_or_license || 'N/A')}</div>
              ${r.decision_reason ? `<div style="font-size:0.78rem;color:#0F172A;margin-top:4px;">Reason: ${esc(r.decision_reason)}</div>` : ''}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${r.signed_proof_url ? `<a href="${safeUrl(r.signed_proof_url)}" target="_blank" rel="noopener" class="btn-portal-outline" style="padding:6px 10px;font-size:0.78rem;">View Proof</a>` : ''}
              ${r.status === 'Pending_Vetting' ? `
                <button type="button" class="btn-portal-primary ctrl-req-accept" data-id="${esc(r.id)}" style="padding:6px 12px;font-size:0.78rem;">Accept</button>
                <button type="button" class="btn-portal-outline ctrl-req-reject" data-id="${esc(r.id)}" style="padding:6px 12px;font-size:0.78rem;color:#DC2626;border-color:#FCA5A5;">Reject</button>
              ` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderPostsTab() {
    return `
      <div class="add-car-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:14px;flex-wrap:wrap;">
          <h3 style="margin:0;color:#163459;">Vehicle Listings</h3>
          <input type="text" id="ctrl-search-post" class="form-input" style="max-width:260px;" placeholder="Search brand, model, dealer..." value="${esc(state.filters.postQ)}" />
        </div>
        ${state.posts.map((p) => `
          <div style="border:1px solid #E2E8F0;border-radius:12px;padding:12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
            <div>
              <strong>${esc(p.year)} ${esc(p.brand)} ${esc(p.model)}</strong> (${esc(p.id)}) — ₹${Number(p.price || 0).toLocaleString('en-IN')}
              <div style="font-size:0.78rem;color:#64748B;">Showroom: ${esc(p.showroom_name || p.showroom_id)} (${esc(p.showroom_city || '')}) • Status: <strong>${esc(p.status)}</strong></div>
            </div>
            ${p.status !== 'Removed' ? `<button type="button" class="btn-portal-outline ctrl-post-remove" data-id="${esc(p.id)}" style="padding:6px 12px;font-size:0.78rem;color:#DC2626;border-color:#FCA5A5;">Remove Post</button>` : '<span style="font-size:0.76rem;color:#991B1B;font-weight:700;">Removed</span>'}
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderUsersTab() {
    const list = state.filters.userType === 'customers' ? state.customers : state.dealers;
    return `
      <div class="add-car-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:14px;flex-wrap:wrap;">
          <div style="display:flex;gap:8px;">
            <button type="button" class="portal-tab-btn ${state.filters.userType === 'dealers' ? 'active' : ''}" id="ctrl-u-dealers">Dealers (${state.dealers.length})</button>
            <button type="button" class="portal-tab-btn ${state.filters.userType === 'customers' ? 'active' : ''}" id="ctrl-u-customers">Customers (${state.customers.length})</button>
          </div>
          <input type="text" id="ctrl-search-user" class="form-input" style="max-width:260px;" placeholder="Search name, email, ID..." value="${esc(state.filters.userQ)}" />
        </div>
        ${list.map((u) => {
          const kind = state.filters.userType === 'customers' ? 'customer' : 'dealer';
          const status = u.status || 'Active';
          return `
            <div style="border:1px solid #E2E8F0;border-radius:12px;padding:12px;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div>
                <strong>${esc(u.name)}</strong> (${esc(u.id)}) — <span style="font-weight:700;">${esc(status)}</span>
                <div style="font-size:0.78rem;color:#64748B;">${esc(u.email)} • ${esc(u.phone)} ${u.city ? `• ${esc(u.city)}` : ''}</div>
              </div>
              <div style="display:flex;gap:8px;">
                ${status !== 'Suspended' ? `<button type="button" class="btn-portal-outline ctrl-user-action" data-kind="${kind}" data-id="${esc(u.id)}" data-action="suspend" style="padding:6px 10px;font-size:0.76rem;">Suspend</button>` : ''}
                ${status !== 'Active' ? `<button type="button" class="btn-portal-primary ctrl-user-action" data-kind="${kind}" data-id="${esc(u.id)}" data-action="activate" style="padding:6px 10px;font-size:0.76rem;">Restore</button>` : ''}
                ${status !== 'Removed' ? `<button type="button" class="btn-portal-outline ctrl-user-action" data-kind="${kind}" data-id="${esc(u.id)}" data-action="remove" style="padding:6px 10px;font-size:0.76rem;color:#DC2626;border-color:#FCA5A5;">Remove</button>` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderSecurityLogsTab() {
    return `
      <div class="add-car-card" style="margin-bottom:16px;">
        <h3 style="margin:0 0 12px;color:#163459;">Recent Security Events</h3>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-size:0.78rem;">
            <thead><tr style="text-align:left;border-bottom:2px solid #E2E8F0;"><th>Time</th><th>IP</th><th>Path</th><th>Decoy / Hit</th><th>Risk</th><th>Action</th><th>User-Agent</th></tr></thead>
            <tbody>
              ${state.securityLogs.map((l) => `<tr style="border-bottom:1px solid #F1F5F9;">
                <td style="padding:6px 4px;">${esc(l.created_at)}</td>
                <td>${esc(l.ip)}</td>
                <td>${esc(l.path)}</td>
                <td>${esc(l.decoy_hit)}</td>
                <td><strong>${Number(l.risk_score || 0)}</strong></td>
                <td>${esc(l.action_taken)}</td>
                <td style="max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(l.user_agent)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
      <div class="add-car-card">
        <h3 style="margin:0 0 12px;color:#163459;">Operator Audit Trail</h3>
        <div style="overflow-x:auto;">
          <table style="width:100%;border-collapse:collapse;font-size:0.78rem;">
            <thead><tr style="text-align:left;border-bottom:2px solid #E2E8F0;"><th>Time</th><th>Actor</th><th>Action</th><th>Target</th><th>Reason</th><th>IP</th></tr></thead>
            <tbody>
              ${state.auditLogs.map((a) => `<tr style="border-bottom:1px solid #F1F5F9;">
                <td style="padding:6px 4px;">${esc(a.created_at)}</td>
                <td>${esc(a.actor_id)}</td>
                <td>${esc(a.action)}</td>
                <td>${esc(a.target_type)}:${esc(a.target_id)}</td>
                <td>${esc(a.reason)}</td>
                <td>${esc(a.ip)}</td>
              </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderConsole() {
    const root = document.getElementById('showroom-portal-root') || document.querySelector('main') || document.body;
    const marketplaceView = document.getElementById('marketplace-view');
    const authOverlay = document.getElementById('buyer-auth-screen');
    if (marketplaceView) marketplaceView.style.display = 'none';
    if (authOverlay) authOverlay.style.display = 'none';

    let bodyHtml = '';
    if (state.activeTab === 'overview') bodyHtml = renderBentoOverview();
    else if (state.activeTab === 'requests') bodyHtml = renderRequestsTab();
    else if (state.activeTab === 'posts') bodyHtml = renderPostsTab();
    else if (state.activeTab === 'users') bodyHtml = renderUsersTab();
    else if (state.activeTab === 'security') bodyHtml = renderSecurityLogsTab();

    root.innerHTML = `
      <div class="container" style="padding-top:24px;padding-bottom:48px;">
        <div class="portal-header-bar">
          <div>
            <h1 style="font-family:var(--font-display);font-size:1.55rem;color:#163459;margin:0;">Operations &amp; Oversight Console</h1>
            <p style="font-size:0.82rem;color:#64748B;margin:4px 0 0;">Protected TOTP-verified session</p>
          </div>
          <button type="button" id="ctrl-btn-logout" class="btn-portal-outline" style="color:#DC2626;border-color:#FCA5A5;">End Session</button>
        </div>
        <div id="ctrl-notice" style="display:none;padding:10px 14px;border-radius:10px;border:1px solid #A7F3D0;margin-bottom:14px;font-size:0.84rem;font-weight:600;"></div>
        <div class="portal-nav-tabs" style="margin-bottom:18px;">
          <button type="button" class="portal-tab-btn ${state.activeTab === 'overview' ? 'active' : ''}" data-ctab="overview">Overview</button>
          <button type="button" class="portal-tab-btn ${state.activeTab === 'requests' ? 'active' : ''}" data-ctab="requests">Dealer Requests</button>
          <button type="button" class="portal-tab-btn ${state.activeTab === 'posts' ? 'active' : ''}" data-ctab="posts">Posts</button>
          <button type="button" class="portal-tab-btn ${state.activeTab === 'users' ? 'active' : ''}" data-ctab="users">Users</button>
          <button type="button" class="portal-tab-btn ${state.activeTab === 'security' ? 'active' : ''}" data-ctab="security">Security &amp; Audit</button>
        </div>
        ${bodyHtml}
      </div>
    `;

    root.querySelectorAll('[data-ctab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeTab = btn.getAttribute('data-ctab');
        renderConsole();
      });
    });

    document.getElementById('ctrl-btn-logout')?.addEventListener('click', async () => {
      try { await ctrlFetch('/api/_ctrl/logout', { method: 'POST', body: '{}' }); } catch (e) {}
      window.location.href = '/';
    });

    document.getElementById('ctrl-search-req')?.addEventListener('change', async (e) => {
      state.filters.reqQ = e.target.value.trim();
      await loadAllData();
      renderConsole();
    });
    document.getElementById('ctrl-search-post')?.addEventListener('change', async (e) => {
      state.filters.postQ = e.target.value.trim();
      await loadAllData();
      renderConsole();
    });
    document.getElementById('ctrl-search-user')?.addEventListener('change', async (e) => {
      state.filters.userQ = e.target.value.trim();
      await loadAllData();
      renderConsole();
    });
    document.getElementById('ctrl-u-dealers')?.addEventListener('click', () => { state.filters.userType = 'dealers'; renderConsole(); });
    document.getElementById('ctrl-u-customers')?.addEventListener('click', () => { state.filters.userType = 'customers'; renderConsole(); });

    root.querySelectorAll('.ctrl-req-accept').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const reason = window.prompt('Approval note / audit reason:', 'Verified dealership documents');
        if (reason === null) return;
        try {
          const res = await ctrlFetch(`/api/_ctrl/requests/${encodeURIComponent(id)}/decision`, {
            method: 'POST', body: JSON.stringify({ decision: 'accept', reason })
          });
          await loadAllData();
          renderConsole();
          showNotice(res.temp_password
            ? `Approved ${res.showroom_id || id}. Issued one-time temporary password: ${res.temp_password}`
            : `Approved ${res.showroom_id || id}. Dealer can log in using this ID and the password created during registration.`);
        } catch (err) { showNotice(err.message, true); }
      });
    });

    root.querySelectorAll('.ctrl-req-reject').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const reason = window.prompt('Rejection reason (required):', 'Incomplete dealership proof');
        if (!reason) return;
        try {
          await ctrlFetch(`/api/_ctrl/requests/${encodeURIComponent(id)}/decision`, {
            method: 'POST', body: JSON.stringify({ decision: 'reject', reason })
          });
          await loadAllData();
          renderConsole();
          showNotice('Request rejected and audited.');
        } catch (err) { showNotice(err.message, true); }
      });
    });

    root.querySelectorAll('.ctrl-post-remove').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const reason = window.prompt('Reason for removing post (required):', 'Policy compliance review');
        if (!reason) return;
        try {
          await ctrlFetch(`/api/_ctrl/posts/${encodeURIComponent(id)}/remove`, {
            method: 'POST', body: JSON.stringify({ reason })
          });
          await loadAllData();
          renderConsole();
          showNotice(`Post ${id} removed.`);
        } catch (err) { showNotice(err.message, true); }
      });
    });

    root.querySelectorAll('.ctrl-user-action').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const kind = btn.getAttribute('data-kind');
        const id = btn.getAttribute('data-id');
        const action = btn.getAttribute('data-action');
        const reason = window.prompt(`Reason to ${action} ${kind} ${id}:`, `${action} action`);
        if (!reason) return;
        try {
          await ctrlFetch(`/api/_ctrl/users/${encodeURIComponent(kind)}/${encodeURIComponent(id)}/status`, {
            method: 'POST', body: JSON.stringify({ action, reason })
          });
          await loadAllData();
          renderConsole();
          showNotice(`Updated ${kind} ${id} (${action}).`);
        } catch (err) { showNotice(err.message, true); }
      });
    });
  }

  window.__CZ_OPEN_CTRL_CONSOLE = async function (csrfToken) {
    if (csrfToken) state.csrfToken = csrfToken;
    await loadAllData();
    renderConsole();
  };
})();
