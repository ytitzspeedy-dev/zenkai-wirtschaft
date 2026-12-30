(() => {
  const appRoot = new URL('.', location.href).pathname;
  const isGitHubPages = location.hostname.endsWith('.github.io') || appRoot !== '/';
  const pageUrl = page => `${appRoot}${page}`;
  const apiUrl = endpoint => `${appRoot}api/${endpoint}`;

  const request = async (url, options = {}) => {
    const response = await fetch(apiUrl(url), {
      credentials: 'same-origin',
      ...options,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Die Anfrage ist fehlgeschlagen.');
    return result;
  };

  const showMessage = (element, message, success = false) => {
    element.textContent = message;
    element.style.color = success ? 'var(--success)' : 'var(--danger)';
  };

  function renderStaticNotice() {
    const notice = document.createElement('aside');
    notice.className = 'account-control static-notice';
    notice.setAttribute('aria-label', 'Hinweis zur Anmeldung');
    const text = document.createElement('span');
    text.textContent = 'GitHub Pages: öffentliche Ansicht. Der sichere Login benötigt den Node-Server.';
    notice.append(text);
    document.body.append(notice);
  }

  async function loginPage() {
    const form = document.getElementById('login-form');
    const message = document.getElementById('login-message');
    const button = form.querySelector('button[type="submit"]');
    if (isGitHubPages) {
      button.disabled = true;
      showMessage(message, 'GitHub Pages unterstützt keinen serverseitigen Login. Diese Website ist hier öffentlich; für die Anmeldung den Node-Server starten.');
      return;
    }

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const data = new FormData(form);
      button.disabled = true;
      showMessage(message, 'Anmeldung wird geprüft …');
      try {
        await request('login', {
          method: 'POST',
          body: JSON.stringify({
            username: data.get('username'),
            password: data.get('password'),
            loginAs: data.get('loginAs')
          })
        });
        location.replace(pageUrl('wirtschaftrechner.html'));
      } catch (error) {
        showMessage(message, error.message);
        button.disabled = false;
      }
    });

    try {
      const session = await request('session');
      if (session.authenticated) location.replace(pageUrl('wirtschaftrechner.html'));
      else button.disabled = false;
    } catch {
      showMessage(message, 'Der Anmeldeserver ist nicht erreichbar.');
    }
  }

  function createAdminDialog() {
    const dialog = document.createElement('dialog');
    dialog.setAttribute('aria-labelledby', 'admin-mode-title');
    const form = document.createElement('form');
    form.method = 'dialog';
    const heading = document.createElement('h2');
    heading.id = 'admin-mode-title';
    heading.textContent = 'Adminmodus aktivieren';
    const label = document.createElement('label');
    label.textContent = 'Admin-Passwort';
    const input = document.createElement('input');
    input.type = 'password';
    input.autocomplete = 'current-password';
    input.required = true;
    label.append(input);
    const message = document.createElement('p');
    message.className = 'auth-message';
    message.setAttribute('aria-live', 'polite');
    const actions = document.createElement('div');
    actions.className = 'row';
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.className = 'main';
    submit.textContent = 'Wechseln';
    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.textContent = 'Abbrechen';
    actions.append(submit, cancel);
    form.append(heading, label, message, actions);
    dialog.append(form);
    document.body.append(dialog);

    cancel.addEventListener('click', () => dialog.close());
    form.addEventListener('submit', async event => {
      event.preventDefault();
      submit.disabled = true;
      try {
        await request('admin-mode', { method: 'POST', body: JSON.stringify({ password: input.value }) });
        dialog.close();
        location.reload();
      } catch (error) {
        showMessage(message, error.message);
      } finally {
        input.value = '';
        submit.disabled = false;
      }
    });
    return { dialog, input };
  }

  function renderControl(session) {
    const control = document.createElement('aside');
    control.className = 'account-control';
    const identity = document.createElement('span');
    identity.textContent = `${session.adminMode ? 'Admin' : 'Angemeldet'}: ${session.username}`;
    control.append(identity);

    if (session.adminMode) {
      const link = document.createElement('a');
      link.href = pageUrl('admin.html');
      link.textContent = 'Konten verwalten';
      control.append(link);
    }

    const modeButton = document.createElement('button');
    modeButton.type = 'button';
    modeButton.textContent = session.adminMode ? 'Adminmodus verlassen' : 'Adminmodus';
    control.append(modeButton);

    const logout = document.createElement('button');
    logout.type = 'button';
    logout.textContent = 'Abmelden';
    control.append(logout);
    document.body.append(control);

    if (session.adminMode) {
      modeButton.addEventListener('click', async () => {
        modeButton.disabled = true;
        try {
          await request('admin-mode/exit', { method: 'POST', body: '{}' });
          location.reload();
        } catch (error) {
          alert(error.message);
          modeButton.disabled = false;
        }
      });
    } else {
      const { dialog, input } = createAdminDialog();
      modeButton.addEventListener('click', () => {
        input.value = '';
        dialog.querySelector('.auth-message').textContent = '';
        dialog.showModal();
        input.focus();
      });
    }

    logout.addEventListener('click', async () => {
      logout.disabled = true;
      try {
        await request('logout', { method: 'POST', body: '{}' });
        location.replace(pageUrl('login.html'));
      } catch (error) {
        alert(error.message);
        logout.disabled = false;
      }
    });
  }

  async function adminPage() {
    const form = document.getElementById('account-form');
    const message = document.getElementById('account-message');
    const list = document.getElementById('account-list');
    const count = document.getElementById('account-count');

    const loadUsers = async () => {
      const result = await request('admin/users');
      count.textContent = `${result.users.length} Konten`;
      list.replaceChildren();
      for (const user of result.users) {
        const row = document.createElement('tr');
        for (const value of [
          user.username,
          user.role === 'admin' ? 'Administrator' : 'Benutzer',
          new Date(user.createdAt).toLocaleDateString('de-DE')
        ]) {
          const cell = document.createElement('td');
          cell.textContent = value;
          row.append(cell);
        }
        list.append(row);
      }
    };

    try {
      await loadUsers();
    } catch (error) {
      showMessage(message, error.message);
      return;
    }

    form.addEventListener('submit', async event => {
      event.preventDefault();
      const submit = form.querySelector('button[type="submit"]');
      const data = new FormData(form);
      submit.disabled = true;
      showMessage(message, 'Konto wird angelegt …');
      try {
        const result = await request('admin/users', {
          method: 'POST',
          body: JSON.stringify({
            username: data.get('username'),
            password: data.get('password'),
            role: data.get('role')
          })
        });
        form.reset();
        showMessage(message, `Konto „${result.user.username}“ wurde angelegt.`, true);
        await loadUsers();
      } catch (error) {
        showMessage(message, error.message);
      } finally {
        submit.disabled = false;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    if (location.pathname === pageUrl('login.html')) return loginPage();
    if (isGitHubPages) {
      if (location.pathname === pageUrl('admin.html')) {
        const main = document.querySelector('main');
        const message = document.createElement('section');
        message.className = 'panel auth-panel';
        const heading = document.createElement('h2');
        heading.textContent = 'Kontenverwaltung nicht verfügbar';
        const text = document.createElement('p');
        text.className = 'mute';
        text.textContent = 'GitHub Pages kann keine Konten serverseitig verwalten. Starte den Node-Server für die geschützte Verwaltung.';
        message.append(heading, text);
        main.replaceWith(message);
      }
      renderStaticNotice();
      return;
    }
    try {
      const session = await request('session');
      if (!session.authenticated) {
        location.replace(pageUrl('login.html'));
        return;
      }
      renderControl(session);
      if (location.pathname === pageUrl('admin.html')) await adminPage();
    } catch (error) {
      console.error('Sitzung konnte nicht geladen werden:', error);
      location.replace(pageUrl('login.html'));
    }
  });
})();
