/*
  scripts.js - versão ampliada
  Requisitos: index.html, diary.html, club.html referenciam este arquivo.
*/
(() => {
  const API_BASE = location.hostname === 'localhost' ? 'http://localhost:3000/api' : '/api';

  // DOM globals
  const modal = document.getElementById('modal');
  const loginBtn = document.getElementById('loginBtn');
  const closeModal = document.getElementById('closeModal');
  const loginForm = document.getElementById('loginForm');
  const registerForm = document.getElementById('registerForm');
  const backupImportInput = document.getElementById('backupImportInput');

  function showModal(m) { if (!m) return; m.style.display = 'flex'; m.setAttribute('aria-hidden','false'); }
  function hideModal(m) { if (!m) return; m.style.display = 'none'; m.setAttribute('aria-hidden','true'); }

  // Modal hooks
  loginBtn?.addEventListener('click', () => showModal(modal));
  closeModal?.addEventListener('click', () => hideModal(modal));
  window.addEventListener('click', e => { if (e.target === modal) hideModal(modal); });

  // Register modal hooks
  const registerModal = document.getElementById('registerModal');
  const openRegister = document.getElementById('openRegister');
  const closeRegister = document.getElementById('closeRegister');
  const cancelRegister = document.getElementById('cancelRegister');
  openRegister?.addEventListener('click', () => showModal(registerModal));
  closeRegister?.addEventListener('click', () => hideModal(registerModal));
  cancelRegister?.addEventListener('click', () => hideModal(registerModal));
  window.addEventListener('click', e => { if (e.target === registerModal) hideModal(registerModal); });

  // Utils
  const utils = {
    nowISO: () => new Date().toISOString(),
    uid(prefix = 'id') { return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2,7)}`; },
    formatDate(d) { try { return new Date(d).toLocaleDateString(); } catch { return d; } },
    escape(s=''){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); },
    toBase64(file){ return new Promise((res,rej)=>{ const r=new FileReader(); r.onload=()=>res(r.result); r.onerror=rej; r.readAsDataURL(file); }); }
  };

  // --- Auth ---
  async function apiLogin(payload) {
    try {
      const res = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Erro de autenticação');
      }
      return await res.json();
    } catch (err) { throw err; }
  }

  async function apiRegister(payload) {
    try {
      const res = await fetch(`${API_BASE}/auth/register`, {
        method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(payload)
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'Erro no registro');
      }
      return await res.json();
    } catch (err) { throw err; }
  }

  loginForm?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const ra = (f.ra?.value || '').trim();
    const dob = f.dob?.value;
    const password = f.password?.value || '';
    if (!ra && !dob) { alert('Por favor, informe seu RA ou data de nascimento.'); return; }
    try {
      const data = await apiLogin({ ra, dob, password });
      if (!data || !data.user) {
        alert('Credenciais inválidas. Verifique seu RA ou data de nascimento e tente novamente.');
        return;
      }
      localStorage.setItem('kk_user', JSON.stringify(data.user));
      localStorage.setItem('kk_token', data.token || '');
      alert(`Bem-vindo, ${data.user.name || 'Estudante'}! Você foi logado com sucesso.`);
      hideModal(modal);
      refreshUIAfterLogin();
    } catch (err) {
      alert('Erro ao fazer login: ' + err.message + '. Tente novamente.');
    }
  });

  registerForm?.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const f = ev.target;
    const ra = (f.ra?.value || '').trim();
    const dob = f.dob?.value;
    const name = f.name?.value.trim();
    const password = f.password?.value || '';
    if (!name) { alert('Por favor, insira um nome válido.'); return; }
    if (!ra && !dob) { alert('Por favor, informe seu RA ou data de nascimento.'); return; }
    try {
      const data = await apiRegister({ ra, dob, name, password });
      if (!data || !data.user) {
        alert('Falha no registro. Verifique os dados e tente novamente.');
        return;
      }
      localStorage.setItem('kk_user', JSON.stringify(data.user));
      localStorage.setItem('kk_token', data.token || '');
      alert(`Conta criada com sucesso! Bem-vindo, ${data.user.name || 'Estudante'}. Você foi logado automaticamente.`);
      hideModal(modal);
      refreshUIAfterLogin();
    } catch (err) {
      alert('Erro ao registrar: ' + err.message + '. Tente novamente.');
    }
  });

  function getAuthToken() { return localStorage.getItem('kk_token') || ''; }
  function getAuthHeaders() { const t = getAuthToken(); return t ? { 'Authorization': `Bearer ${t}` } : {}; }

  function logout() {
    localStorage.removeItem('kk_user');
    localStorage.removeItem('kk_token');
    const greet = document.querySelector('.user-greet');
    if (greet) greet.remove();
    alert('Logout realizado com sucesso. Até logo!');
    // Refresh the page to update UI
    window.location.reload();
  }

  function refreshUIAfterLogin(){
    const u = JSON.parse(localStorage.getItem('kk_user') || 'null');
    const loginBtn = document.getElementById('loginBtn');
    if (u) {
      // hide login button when logged in
      if (loginBtn) loginBtn.style.display = 'none';
      // show basic greeting in header if present
      const header = document.querySelector('.header-inner');
      if (header) {
        let el = header.querySelector('.user-greet');
        if (!el) {
          el = document.createElement('div'); el.className = 'user-greet';
          header.appendChild(el);
        }
        el.innerHTML = `Olá, <span id="kkUserName">${u.name || u.ra || 'Estudante'}</span> <button id="editUserNameBtn" class="btn outline small">Editar nome</button> <button id="logoutBtn" class="btn outline small">Logout</button>`;
        document.getElementById('editUserNameBtn')?.addEventListener('click', openEditUserNameModal);
        document.getElementById('logoutBtn')?.addEventListener('click', logout);
      }
    } else {
      // show login button when not logged in
      if (loginBtn) loginBtn.style.display = 'inline-flex';
      // remove greeting if present
      const greet = document.querySelector('.user-greet');
      if (greet) greet.remove();
    }
  }

  function openEditUserNameModal() {
    const u = JSON.parse(localStorage.getItem('kk_user') || 'null');
    if (!u) return;
    let m = document.getElementById('editUserNameModal');
    if (!m) {
      m = document.createElement('div'); m.id = 'editUserNameModal'; m.className = 'modal'; m.style.display = 'flex';
      m.innerHTML = `
        <div class="modal-panel" role="dialog" aria-modal="true">
          <button class="modal-close" id="editUserNameModal_close">&times;</button>
          <h3>Editar nome de usuário</h3>
          <form id="editUserNameForm">
            <label>Nome<input name="name" required value="${u.name || ''}" /></label>
            <div style="margin-top:.6rem">
              <button class="btn primary" type="submit">Salvar</button>
              <button class="btn outline" type="button" id="editUserNameModal_cancel">Cancelar</button>
            </div>
          </form>
        </div>`;
      document.body.appendChild(m);
      document.getElementById('editUserNameModal_close').addEventListener('click', ()=>m.remove());
      document.getElementById('editUserNameModal_cancel').addEventListener('click', ()=>m.remove());
      document.getElementById('editUserNameForm').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const f = ev.target;
        const newName = f.name.value.trim();
        if (!newName) return alert('Nome obrigatório');
        // Chama API para atualizar nome
        try {
          const userId = u.id;
          const res = await fetch(`${API_BASE}/user/${userId}/nome`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: newName, ra: u.ra, dob: u.dob })
          });
          if (res.ok) {
            const updated = await res.json();
            localStorage.setItem('kk_user', JSON.stringify(updated));
            refreshUIAfterLogin();
            m.remove();
            return;
          }
        } catch {}
        // fallback local
        u.name = newName;
        localStorage.setItem('kk_user', JSON.stringify(u));
        refreshUIAfterLogin();
        m.remove();
      });
    }
    m.style.display = 'flex';
  }

  // --- Backup import/export (tries server, fallback local) ---
  async function exportBackup() {
    try {
      const res = await fetch(`${API_BASE}/backup`);
      if (res.ok) {
        const data = await res.json();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        downloadBlob(blob, `kidkinder-server-backup-${new Date().toISOString().slice(0,10)}.json`);
        return;
      }
    } catch {}
    // local fallback
    const payload = {
      meta: { exportedAt: utils.nowISO(), app: 'KidKinder' },
      diary: JSON.parse(localStorage.getItem('kk_diary') || '[]'),
      clubs: JSON.parse(localStorage.getItem('kk_clubs') || '[]'),
      users: JSON.parse(localStorage.getItem('kk_user') || 'null')
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `kidkinder-local-backup-${new Date().toISOString().slice(0,10)}.json`);
  }
  function downloadBlob(blob, filename){
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  }

  async function importBackupFile(file){
    if (!file) return;
    const txt = await file.text();
    let data;
    try { data = JSON.parse(txt); } catch { alert('Arquivo inválido'); return; }
    if (!confirm('Restaurar backup irá sobrescrever dados locais. Continuar?')) return;
    // try server import
    try {
      const res = await fetch(`${API_BASE}/backup/import`, { method:'POST', headers: {'Content-Type':'application/json', ...getAuthHeaders()}, body: JSON.stringify(data) });
      if (res.ok) { alert('Backup importado no servidor.'); return; }
    } catch {}
    if (data.diary) localStorage.setItem('kk_diary', JSON.stringify(data.diary));
    if (data.clubs) localStorage.setItem('kk_clubs', JSON.stringify(data.clubs));
    if (data.user) localStorage.setItem('kk_user', JSON.stringify(data.user));
    alert('Backup restaurado localmente.');
    // refresh pages if open
    if (document.getElementById('entriesContainer')) renderDiaryList();
    if (document.getElementById('clubsList')) renderClubsList();
  }

  document.querySelectorAll('button[data-action="backup-manual"]').forEach(b => {
    b.addEventListener('click', (e) => {
      if (e.altKey && backupImportInput) { backupImportInput.click(); return; }
      exportBackup();
    });
  });
  document.querySelectorAll('button[data-action="backup-auto"]').forEach(b => b.addEventListener('click', () => alert('Configurar backups automáticos (simulação).')));
  backupImportInput?.addEventListener('change', (ev) => { const f = ev.target.files?.[0]; if (f) importBackupFile(f); ev.target.value = ''; });

  // --- KK API wrapper with server fallback ---
  const KK = {
    async loadDiary(){
      const user = JSON.parse(localStorage.getItem('kk_user') || 'null');
      const userKey = user ? 'kk_diary_' + (user.ra || user.id) : 'kk_diary';
      try {
        const userId = user ? user.id : null;
        const url = userId ? `${API_BASE}/diary?userId=${encodeURIComponent(userId)}` : `${API_BASE}/diary`;
        const res = await fetch(url);
        if (res.ok) return await res.json();
      } catch {}
      return JSON.parse(localStorage.getItem(userKey) || '[]');
    },
    async saveDiaryEntry(entry){
      const user = JSON.parse(localStorage.getItem('kk_user') || 'null');
      const userKey = user ? 'kk_diary_' + (user.ra || user.id) : 'kk_diary';
      if (user && user.id && !entry.userId) entry.userId = user.id;
      try {
        const method = entry.id ? 'PUT' : 'POST';
        const url = entry.id ? `${API_BASE}/diary/${entry.id}` : `${API_BASE}/diary`;
        const res = await fetch(url, { method, headers: {'Content-Type':'application/json', ...getAuthHeaders()}, body: JSON.stringify(entry) });
        if (res.ok) return await res.json();
      } catch {}
      // local fallback
      const arr = JSON.parse(localStorage.getItem(userKey) || '[]');
      if (entry.id) {
        const i = arr.findIndex(x=>x.id===entry.id);
        if (i>=0) arr[i] = entry; else arr.unshift(entry);
      } else { entry.id = utils.uid('e'); arr.unshift(entry); }
      localStorage.setItem(userKey, JSON.stringify(arr));
      return entry;
    },
    async removeDiaryEntry(id){
      const user = JSON.parse(localStorage.getItem('kk_user') || 'null');
      const userKey = user ? 'kk_diary_' + (user.ra || user.id) : 'kk_diary';
      try { const res = await fetch(`${API_BASE}/diary/${id}`, { method:'DELETE', headers: getAuthHeaders() }); if (res.ok) return; } catch {}
      const arr = JSON.parse(localStorage.getItem(userKey) || '[]').filter(x=>x.id!==id);
      localStorage.setItem(userKey, JSON.stringify(arr));
    },
    async loadClubs(){
      const user = JSON.parse(localStorage.getItem('kk_user') || 'null');
      const userKey = user ? 'kk_clubs_' + (user.ra || user.id) : 'kk_clubs';
      try {
        const userId = user ? user.id : null;
        const url = userId ? `${API_BASE}/clubs?userId=${encodeURIComponent(userId)}` : `${API_BASE}/clubs`;
        const res = await fetch(url);
        if (res.ok) return await res.json();
      } catch {}
      return JSON.parse(localStorage.getItem(userKey) || '[]');
    },
    async saveClub(club){
      // Garante que o userId do usuário logado está presente
      const user = JSON.parse(localStorage.getItem('kk_user') || 'null');
      const userKey = user ? 'kk_clubs_' + (user.ra || user.id) : 'kk_clubs';
      if (user && user.id && !club.userId) club.userId = user.id;
      // Para novos clubes, adicionar o criador como Líder
      if (!club.id && user && user.id) {
        club.members = club.members || [];
        if (!club.members.some(m => m.id === user.id)) {
          club.members.push({ id: user.id, name: user.name, role: 'Líder', addedAt: utils.nowISO() });
        }
      }
      try {
        const method = club.id ? 'PUT' : 'POST';
        const url = club.id ? `${API_BASE}/clubs/${club.id}` : `${API_BASE}/clubs`;
        const res = await fetch(url, { method, headers: {'Content-Type':'application/json', ...getAuthHeaders()}, body: JSON.stringify(club) });
        if (res.ok) return await res.json();
      } catch {}
      const arr = JSON.parse(localStorage.getItem(userKey) || '[]');
      if (club.id) {
        const i = arr.findIndex(x=>x.id===club.id); if (i>=0) arr[i]=club; else arr.push(club);
      } else { club.id = utils.uid('c'); arr.push(club); }
      localStorage.setItem(userKey, JSON.stringify(arr));
      return club;
    },
    async deleteClub(id){
      const user = JSON.parse(localStorage.getItem('kk_user') || 'null');
      const userKey = user ? 'kk_clubs_' + (user.ra || user.id) : 'kk_clubs';
      try { const res = await fetch(`${API_BASE}/clubs/${id}`, { method:'DELETE', headers:getAuthHeaders() }); if (res.ok) return; } catch {}
      const arr = JSON.parse(localStorage.getItem(userKey) || '[]').filter(x=>x.id!==id);
      localStorage.setItem(userKey, JSON.stringify(arr));
    }
  };

  // expose for modal editors
  window.KK = KK;

  // Helper function to get user role in club
  function getUserRoleInClub(club) {
    const user = JSON.parse(localStorage.getItem('kk_user') || 'null');
    if (!user) return null;
    const member = club.members?.find(m => m.id === user.id);
    return member ? member.role : null;
  }

  // --- Diary page rendering & editor ---
  async function renderDiaryList(filterText = '') {
    const container = document.getElementById('entriesContainer');
    if (!container) return;
    const user = JSON.parse(localStorage.getItem('kk_user') || 'null');
    if (!user) {
      container.innerHTML = '<p class="muted">Faça login para ver suas entradas do diário.</p>';
      return;
    }
    const list = await KK.loadDiary();
    const filtered = list.filter(e => {
      if (!filterText) return true;
      const t = filterText.toLowerCase();
      return (e.title||'').toLowerCase().includes(t) || (e.content||'').toLowerCase().includes(t) || (e.tags||[]).join(',').toLowerCase().includes(t);
    });
    container.innerHTML = '';
    if (!filtered.length) { container.innerHTML = '<p class="muted">Nenhuma entrada encontrada.</p>'; return; }
    filtered.forEach(e => {
      const el = document.createElement('article'); el.className = 'entry card';
      el.innerHTML = `
        <header class="entry-head">
          <h3>${utils.escape(e.title || 'Sem título')}</h3>
          <div><time>${e.date ? utils.formatDate(e.date) : ''}</time></div>
        </header>
        <p class="entry-excerpt">${utils.escape((e.content||'').slice(0,300))}${(e.content||'').length>300?'...':''}</p>
        <div class="entry-tags">${(e.tags||[]).map(t=>`<span class="tag">${utils.escape(t)}</span>`).join(' ')}</div>
        <div class="entry-actions">
          <button class="btn outline small" data-act="edit" data-id="${e.id}">Editar</button>
          <button class="btn outline small" data-act="export" data-id="${e.id}">Exportar</button>
          <button class="btn outline small" data-act="delete" data-id="${e.id}">Excluir</button>
        </div>
      `;
      container.appendChild(el);
    });
    container.querySelectorAll('button[data-act]').forEach(btn => btn.addEventListener('click', handleDiaryAction));
  }

  async function handleDiaryAction(ev){
    const id = ev.currentTarget.dataset.id;
    const act = ev.currentTarget.dataset.act;
    if (act === 'edit') openEntryEditor(id);
    if (act === 'delete' && confirm('Excluir entrada?')) { await KK.removeDiaryEntry(id); renderDiaryList(document.getElementById('searchDiary')?.value||''); }
    if (act === 'export') {
      const list = await KK.loadDiary();
      const entry = list.find(x=>x.id===id);
      if (!entry) return;
      const blob = new Blob([JSON.stringify(entry, null, 2)], { type: 'application/json' });
      downloadBlob(blob, `diary-${id}.json`);
    }
  }

  // entry editor modal (rich-ish)
  async function openEntryEditor(id){
    const user = JSON.parse(localStorage.getItem('kk_user') || 'null');
    if (!user) return alert('Faça login para editar entradas do diário.');
    const list = await KK.loadDiary();
    const entry = list.find(x=>x.id===id) || { title:'', date:'', content:'', tags:[], attachments:[] };
    const modalId = 'entryEditorModal';
    // build modal if not exists
    let m = document.getElementById(modalId);
    if (!m) {
      m = document.createElement('div'); m.id = modalId; m.className = 'modal'; m.style.display = 'flex';
      m.innerHTML = `
        <div class="modal-panel" role="dialog" aria-modal="true">
          <button class="modal-close" id="${modalId}_close">&times;</button>
          <h3>Editor de Entrada</h3>
          <form id="${modalId}_form" class="editor-form">
            <label>Título<input name="title" required /></label>
            <label>Data<input type="date" name="date" /></label>
            <label>Tags (vírgula)<input name="tags" placeholder="ex: prova, projeto" /></label>
            <label>Conteúdo<textarea name="content" rows="8"></textarea></label>
            <label>Anexos<input type="file" name="attachments" multiple /></label>
            <div class="editor-attachments" id="${modalId}_attachments"></div>
            <div style="margin-top:.6rem">
              <button class="btn primary" type="submit">Salvar</button>
              <button class="btn outline" type="button" id="${modalId}_cancel">Cancelar</button>
            </div>
          </form>
        </div>`;
      document.body.appendChild(m);
      document.getElementById(`${modalId}_close`).addEventListener('click', ()=>m.remove());
      document.getElementById(`${modalId}_cancel`).addEventListener('click', ()=>m.remove());
      document.getElementById(`${modalId}_form`).addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const f = ev.target;
        const obj = {
          id: entry.id,
          title: f.title.value.trim(),
          date: f.date.value,
          content: f.content.value.trim(),
          tags: f.tags.value.split(',').map(t=>t.trim()).filter(Boolean),
          attachments: entry.attachments || []
        };
        // process new files
        const files = f.attachments.files;
        for (let i=0;i<files.length;i++){
          try {
            const b = await utils.toBase64(files[i]);
            obj.attachments.push({ id: utils.uid('a'), name: files[i].name, data: b, uploadedAt: utils.nowISO() });
          } catch (err) { console.warn('attach fail', err); }
        }
        await KK.saveDiaryEntry(obj);
        m.remove();
        renderDiaryList(document.getElementById('searchDiary')?.value||'');
      });
    }
    // fill values
    const form = m.querySelector('form');
    form.title.value = entry.title || '';
    form.date.value = entry.date || '';
    form.content.value = entry.content || '';
    form.tags.value = (entry.tags||[]).join(', ');
    // show attachments preview
    const attCont = m.querySelector('.editor-attachments');
    attCont.innerHTML = '';
    (entry.attachments||[]).forEach(a => {
      const p = document.createElement('div'); p.className='attachment-item';
      p.innerHTML = `<span>${utils.escape(a.name)}</span> <button class="btn outline small" data-id="${a.id}">Remover</button>`;
      p.querySelector('button')?.addEventListener('click', async () => {
        entry.attachments = (entry.attachments||[]).filter(x=>x.id!==a.id);
        // update saved state temporarily
        await KK.saveDiaryEntry(entry);
        openEntryEditor(entry.id); // reopen to refresh
      });
      attCont.appendChild(p);
    });
    m.style.display = 'flex';
  }

  // --- Clubs page rendering & editor ---
  async function renderClubsList(){
    const list = await KK.loadClubs();
    const container = document.getElementById('clubsList');
    const sideList = document.querySelector('.side-nav.clubs-side');
    if (sideList) {
      sideList.innerHTML = '';
      list.forEach(c => {
        const a = document.createElement('a'); a.href='#'; a.className='side-item';
        a.textContent = c.name; a.dataset.id = c.id;
        a.addEventListener('click', (ev)=>{ ev.preventDefault(); openClubDetail(c.id); document.querySelectorAll('.side-item').forEach(x=>x.classList.remove('active')); a.classList.add('active'); });
        sideList.appendChild(a);
      });
    }
    if (!container) return;
    container.innerHTML = '';
    if (!list.length) { container.innerHTML = '<p class="muted">Nenhum clube cadastrado.</p>'; return; }
    list.forEach(c => {
      const card = document.createElement('div'); card.className = 'card';
      card.innerHTML = `
        <h3>${utils.escape(c.name)}</h3>
        <p class="muted">${utils.escape(c.description || '')}</p>
        <div class="club-actions">
          <button class="btn outline small" data-id="${c.id}" data-act="open">Abrir</button>
          <button class="btn outline small" data-id="${c.id}" data-act="edit">Editar</button>
          <button class="btn outline small" data-id="${c.id}" data-act="delete">Excluir</button>
        </div>
      `;
      container.appendChild(card);
    });
    container.querySelectorAll('button[data-act]').forEach(b=>b.addEventListener('click', handleClubAction));
  }

  async function handleClubAction(ev){
    const id = ev.currentTarget.dataset.id;
    const act = ev.currentTarget.dataset.act;
    if (act === 'open') openClubDetail(id);
    if (act === 'edit') openClubEditor(id);
    if (act === 'delete' && confirm('Excluir clube?')) { await KK.deleteClub(id); renderClubsList(); }
  }

  // club detail panel (members, meetings, media, indicators)
  async function openClubDetail(id){
    const list = await KK.loadClubs();
    const club = list.find(x=>x.id === id);
    if (!club) return alert('Clube não encontrado');
    const userRole = getUserRoleInClub(club);
    const isLeader = userRole === 'Líder';
    const isViceLeader = userRole === 'Vice-Líder';
    const isMember = userRole === 'Membro';
    const canEdit = isLeader || isViceLeader;
    const canManageMembers = canEdit;
    const canManageMeetings = canEdit;
    const canManageMedia = canEdit;
    const canManageIndicators = canEdit; // Members can add, but only Leaders/Vice-Leaders can remove

    const panelId = 'clubDetailPanel';
    let p = document.getElementById(panelId);
    if (!p) {
      p = document.createElement('div'); p.id = panelId; p.className = 'club-panel card';
      document.getElementById('clubDetailTarget')?.appendChild(p);
    }
    // ensure structure
    club.members = club.members || [];
    club.meetings = club.meetings || [];
    club.media = club.media || [];
    club.indicators = club.indicators || [];

    p.innerHTML = `
      <div class="club-header">
        <h2>${utils.escape(club.name)}</h2>
        <div class="club-controls">
          ${canEdit ? '<button class="btn outline small" id="club_edit">Editar</button>' : ''}
          <button class="btn outline small" id="club_export">Exportar</button>
        </div>
      </div>
      <p class="muted">${utils.escape(club.description || '')}</p>
      <section class="club-section">
        <h4>Membros</h4>
        <ul class="list club-members" id="club_members"></ul>
        ${canManageMembers ? `
        <div class="club-member-form">
          <input id="member_name" placeholder="Nome" />
          <select id="member_role">
            <option value="Membro">Membro</option>
            ${isLeader ? '<option value="Vice-Líder">Vice-Líder</option><option value="Líder">Líder</option>' : ''}
          </select>
          <button class="btn primary" id="member_add">Adicionar</button>
        </div>` : ''}
      </section>
      <section class="club-section">
        <h4>Reuniões / Atas</h4>
        <div id="club_meetings"></div>
        ${canManageMeetings ? '<button class="btn outline" id="meeting_add">Nova Ata</button>' : ''}
      </section>
      <section class="club-section">
        <h4>Arquivo de Mídia</h4>
        <div class="club-media" id="club_media"></div>
        ${canManageMedia ? '<input type="file" id="club_media_file" style="display:none" accept="image/*,video/*" /><button class="btn outline" id="media_upload">Enviar Mídia</button>' : ''}
      </section>
      <section class="club-section">
        <h4>Metas & Indicadores</h4>
        <div id="club_indicators"></div>
        <button class="btn outline" id="indicator_add">Adicionar Indicador</button>
      </section>
    `;
    // bind actions
    if (canEdit) p.querySelector('#club_edit')?.addEventListener('click', ()=> openClubEditor(club.id));
    p.querySelector('#club_export')?.addEventListener('click', ()=> { downloadBlob(new Blob([JSON.stringify(club, null, 2)], {type:'application/json'}), `club-${club.id}.json`); });

    const membersUl = p.querySelector('#club_members');
    function renderMembers(){
      membersUl.innerHTML = '';
      (club.members||[]).forEach(mbr => {
        const li = document.createElement('li');
        li.innerHTML = `${utils.escape(mbr.name)} — <em>${utils.escape(mbr.role||'Membro')}</em> ${canManageMembers ? '<button class="btn outline small" data-id="' + mbr.id + '">Remover</button>' : ''}`;
        if (canManageMembers) li.querySelector('button')?.addEventListener('click', async ()=> {
          club.members = (club.members||[]).filter(x=>x.id!==mbr.id);
          await KK.saveClub(club); renderMembers();
        });
        membersUl.appendChild(li);
      });
    }
    renderMembers();

    if (canManageMembers) {
      // Member search and add
      let searchTimeout;
      const memberNameInput = p.querySelector('#member_name');
      const memberRoleInput = p.querySelector('#member_role');
      const memberAddBtn = p.querySelector('#member_add');
      const searchResults = document.createElement('ul'); searchResults.id = 'member_search_results'; searchResults.className = 'search-results';
      memberNameInput.parentNode.insertBefore(searchResults, memberNameInput.nextSibling);

      memberNameInput.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        clearTimeout(searchTimeout);
        if (!query) { searchResults.innerHTML = ''; return; }
        searchTimeout = setTimeout(async () => {
          try {
            const res = await fetch(`${API_BASE}/users/search?q=${encodeURIComponent(query)}`);
            if (res.ok) {
              const users = await res.json();
              searchResults.innerHTML = '';
              users.forEach(u => {
                const li = document.createElement('li');
                li.textContent = `${u.name} (RA: ${u.ra || 'N/A'})`;
                li.addEventListener('click', () => {
                  memberNameInput.value = u.name;
                  searchResults.innerHTML = '';
                  memberNameInput.dataset.selectedUserId = u.id;
                });
                searchResults.appendChild(li);
              });
            }
          } catch (err) { console.warn('Search failed', err); }
        }, 300);
      });

      memberAddBtn?.addEventListener('click', async ()=>{
        const name = memberNameInput.value.trim();
        const role = memberRoleInput.value;
        const userId = memberNameInput.dataset.selectedUserId;
        if (!name) return alert('Nome obrigatório');
        if (!userId) return alert('Selecione um usuário registrado da lista');
        // Check if already member
        if (club.members.some(m => m.id === userId)) return alert('Usuário já é membro');
        club.members.push({ id: userId, name, role, addedAt: utils.nowISO() });
        memberNameInput.value=''; memberRoleInput.value='Membro'; delete memberNameInput.dataset.selectedUserId;
        await KK.saveClub(club); renderMembers();
      });
    }

    // meetings
    const meetingsDiv = p.querySelector('#club_meetings');
    function renderMeetings(){
      meetingsDiv.innerHTML = '';
      (club.meetings||[]).slice().reverse().forEach(mt => {
        const d = document.createElement('div'); d.className='meeting-item';
        d.innerHTML = `<strong>${utils.formatDate(mt.date)}</strong> — ${utils.escape(mt.title||'Ata')}<div class="muted">${utils.escape(mt.notes||'')}</div>
          ${canManageMeetings ? '<div><button class="btn outline small" data-id="' + mt.id + '" data-act="del">Excluir</button></div>' : ''}`;
        if (canManageMeetings) d.querySelector('button[data-act]')?.addEventListener('click', async ()=>{
          if (!confirm('Excluir ata?')) return;
          club.meetings = (club.meetings||[]).filter(x=>x.id!==mt.id);
          await KK.saveClub(club); renderMeetings();
        });
        meetingsDiv.appendChild(d);
      });
    }
    renderMeetings();
    if (canManageMeetings) p.querySelector('#meeting_add')?.addEventListener('click', async ()=>{
      const title = prompt('Título da ata/reunião:') || 'Reunião';
      const notes = prompt('Observações / pauta:') || '';
      club.meetings = club.meetings || [];
      club.meetings.push({ id: utils.uid('meet'), title, notes, date: utils.nowISO() });
      await KK.saveClub(club); renderMeetings();
    });

    // media
    const mediaDiv = p.querySelector('#club_media');
    function renderMedia(){
      mediaDiv.innerHTML = '';
      (club.media||[]).forEach(ms => {
        const item = document.createElement('div'); item.className = 'media-item';
        if (ms.type && ms.type.startsWith('image/')) {
          item.innerHTML = `<img src="${ms.data}" alt="${utils.escape(ms.name)}" />`;
        } else {
          item.innerHTML = `<a href="${ms.data}" target="_blank">${utils.escape(ms.name)}</a>`;
        }
        if (canManageMedia) {
          const del = document.createElement('button'); del.className='btn outline small'; del.textContent='Remover';
          del.addEventListener('click', async ()=>{ club.media = (club.media||[]).filter(x=>x.id!==ms.id); await KK.saveClub(club); renderMedia(); });
          item.appendChild(del);
        }
        mediaDiv.appendChild(item);
      });
    }
    renderMedia();
    if (canManageMedia) {
      p.querySelector('#media_upload')?.addEventListener('click', ()=> p.querySelector('#club_media_file').click());
      p.querySelector('#club_media_file')?.addEventListener('change', async (ev)=> {
        const f = ev.target.files?.[0]; if (!f) return;
        try {
          const b = await utils.toBase64(f);
          club.media = club.media || [];
          club.media.push({ id: utils.uid('md'), name: f.name, data: b, type: f.type, uploadedAt: utils.nowISO() });
          await KK.saveClub(club); renderMedia();
        } catch (err) { console.warn(err); alert('Falha no upload'); }
        ev.target.value = '';
      });
    }

    // indicators
    const indDiv = p.querySelector('#club_indicators');
    function renderIndicators(){
      indDiv.innerHTML = '';
      (club.indicators||[]).forEach(ind => {
        const d = document.createElement('div'); d.className='indicator';
        d.innerHTML = `<strong>${utils.escape(ind.name)}</strong>: ${utils.escape(String(ind.value))} ${canManageIndicators ? '<button class="btn outline small" data-id="' + ind.id + '">Remover</button>' : ''}`;
        if (canManageIndicators) d.querySelector('button')?.addEventListener('click', async ()=> { club.indicators = (club.indicators||[]).filter(x=>x.id!==ind.id); await KK.saveClub(club); renderIndicators(); });
        indDiv.appendChild(d);
      });
    }
    renderIndicators();
    p.querySelector('#indicator_add')?.addEventListener('click', async ()=> {
      const name = prompt('Nome do indicador:'); if (!name) return;
      const value = prompt('Valor (número ou texto):') || '0';
      club.indicators = club.indicators || [];
      club.indicators.push({ id: utils.uid('ind'), name, value });
      await KK.saveClub(club); renderIndicators();
    });
  }

  // club editor (create/edit)
  async function openClubEditor(id){
    const list = await KK.loadClubs();
    const club = list.find(x=>x.id===id) || { name:'', description:'', members:[], meetings:[], media:[], indicators:[] };
    const modalId = 'clubEditorModal';
    let m = document.getElementById(modalId);
    if (!m) {
      m = document.createElement('div'); m.id = modalId; m.className = 'modal'; m.style.display='flex';
      m.innerHTML = `
        <div class="modal-panel" role="dialog" aria-modal="true">
          <button class="modal-close" id="${modalId}_close">&times;</button>
          <h3>Clube / Projeto</h3>
          <form id="${modalId}_form">
            <label>Nome<input name="name" required /></label>
            <label>Descrição<textarea name="description" rows="4"></textarea></label>
            <div style="margin-top:.6rem">
              <button class="btn primary" type="submit">Salvar</button>
              <button class="btn outline" type="button" id="${modalId}_cancel">Cancelar</button>
            </div>
          </form>
        </div>`;
      document.body.appendChild(m);
      document.getElementById(`${modalId}_close`).addEventListener('click', ()=>m.remove());
      document.getElementById(`${modalId}_cancel`).addEventListener('click', ()=>m.remove());
      document.getElementById(`${modalId}_form`).addEventListener('submit', async (ev)=> {
        ev.preventDefault();
        const f = ev.target;
        const obj = { id: club.id, name: f.name.value.trim(), description: f.description.value.trim(), members: club.members||[], meetings: club.meetings||[], media: club.media||[], indicators: club.indicators||[] };
        await KK.saveClub(obj);
        m.remove();
        renderClubsList();
      });
    }
    const form = m.querySelector('form');
    form.name.value = club.name || '';
    form.description.value = club.description || '';
    m.style.display = 'flex';
  }

  // Expose editors to window for inline buttons
  window.openEntryEditor = openEntryEditor;
  window.openClubEditor = openClubEditor;
  window.openClubDetail = openClubDetail;

  // wire page-specific initializations
  document.addEventListener('DOMContentLoaded', () => {
    refreshUIAfterLogin();
    const search = document.getElementById('searchDiary');
    if (search) {
      search.addEventListener('input', (e)=> renderDiaryList(e.target.value));
    }
    const newEntryBtn = document.getElementById('newEntry');
    if (newEntryBtn) newEntryBtn.addEventListener('click', ()=> openEntryEditor());

    const newProjectBtn = document.getElementById('newProject');
    if (newProjectBtn) newProjectBtn.addEventListener('click', ()=> openClubEditor());

    if (document.getElementById('entriesContainer')) renderDiaryList();
    if (document.getElementById('clubsList')) renderClubsList();
  });

  // expose export/import helpers for console/testing
  window.KKutils = { exportBackup, importBackupFile };
})();