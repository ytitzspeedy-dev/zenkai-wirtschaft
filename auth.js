(() => {
  const request = async (url, options = {}) => {
    const response = await fetch(url, {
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

  async function loginPage() {
    const form = document.getElementById('login-form');
    const message = document.getElementById('login-message');
    const button = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const data = new FormData(form);
      button.disabled = true;
      showMessage(message, 'Anmeldung wird geprüft …');
      try {
        await request('/api/login', {
          method: 'POST',
          body: JSON.stringify({
            username: data.get('username'),
            password: data.get('password'),
            loginAs: data.get('loginAs')
          })
        });
        location.replace('/wirtschaftrechner.html');
      } catch (error) {
        showMessage(message, error.message);
        button.disabled = false;
      }
    });

    try {
      const session = await request('/api/session');
      if (session.authenticated) location.replace('/wirtschaftrechner.html');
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
        await request('/api/admin-mode', { method: 'POST', body: JSON.stringify({ password: input.value }) });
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
      link.href = '/admin.html';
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
          await request('/api/admin-mode/exit', { method: 'POST', body: '{}' });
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
        await request('/api/logout', { method: 'POST', body: '{}' });
        location.replace('/login.html');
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
      const result = await request('/api/admin/users');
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
        const result = await request('/api/admin/users', {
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
    if (location.pathname === '/login.html') return loginPage();
    try {
      const session = await request('/api/session');
      if (!session.authenticated) {
        location.replace('/login.html');
        return;
      }
      renderControl(session);
      if (location.pathname === '/admin.html') await adminPage();
    } catch (error) {
      console.error('Sitzung konnte nicht geladen werden:', error);
      location.replace('/login.html');
    }
  });
})();
