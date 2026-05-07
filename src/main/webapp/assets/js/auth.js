const API_BASE = '/chatbot/api/auth';

const registerTab = document.getElementById('registerTab');
const loginTab = document.getElementById('loginTab');
const registerForm = document.getElementById('registerForm');
const loginForm = document.getElementById('loginForm');
const authMessage = document.getElementById('authMessage');
const verifyState = document.getElementById('verifyState');

function toggleForms(isRegister) {
    registerForm.classList.toggle('hidden', !isRegister);
    loginForm.classList.toggle('hidden', isRegister);
    registerTab.classList.toggle('btn-primary', isRegister);
    loginTab.classList.toggle('btn-primary', !isRegister);
    registerTab.classList.toggle('btn', !isRegister);
    loginTab.classList.toggle('btn', isRegister);
    authMessage.textContent = '';
    authMessage.className = 'auth-message';
    verifyState?.classList.add('hidden');
}

registerTab?.addEventListener('click', () => toggleForms(true));
loginTab?.addEventListener('click', () => toggleForms(false));

registerForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = document.getElementById('registerEmail').value.trim();
    const password = document.getElementById('registerPassword').value.trim();
    authMessage.className = 'auth-message';

    try {
        const response = await fetch(`${API_BASE}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();
        authMessage.textContent = data.message || 'Unexpected response';
        authMessage.classList.add(response.ok ? 'success' : 'error');

        if (response.ok) {
            verifyState?.classList.remove('hidden');
        }
    } catch (error) {
        authMessage.textContent = 'Unable to register right now. Please try again.';
        authMessage.classList.add('error');
    }
});

loginForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    const email = document.getElementById('loginEmail').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    try {
        const response = await fetch(`${API_BASE}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();
        if (response.ok && data.token) {
            localStorage.setItem('chatbot_token', data.token);
            window.location.href = '/chatbot/chat';
            return;
        }

        authMessage.textContent = data.message || 'Login failed';
        authMessage.className = 'auth-message error';
    } catch (error) {
        authMessage.textContent = 'Unable to login right now. Please try again.';
        authMessage.className = 'auth-message error';
    }
});

toggleForms(true);
