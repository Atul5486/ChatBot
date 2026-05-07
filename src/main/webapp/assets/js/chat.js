const CHAT_API = '/chatbot/api/chat';

const chatBox = document.getElementById('chatBox');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');
const chatError = document.getElementById('chatError');
const logoutBtn = document.getElementById('logoutBtn');
const refreshBtn = document.getElementById('refreshBtn');
const newChatBtn = document.getElementById('newChatBtn');
const chatList = document.getElementById('chatList');
const deactivateBtn = document.getElementById('deactivateBtn');
const sidebarToggle = document.getElementById('sidebarToggle');
const mobileSidebarToggle = document.getElementById('mobileSidebarToggle');
const sidebarBackdrop = document.getElementById('sidebarBackdrop');
const chatLayout = document.getElementById('chatLayout');
const welcomeHeading = document.getElementById('welcomeHeading');
const openProfileBtn = document.getElementById('openProfileBtn');
const closeProfileBtn = document.getElementById('closeProfileBtn');
const profileModal = document.getElementById('profileModal');
const profileEmail = document.getElementById('profileEmail');
const profileUsername = document.getElementById('profileUsername');
const saveProfileBtn = document.getElementById('saveProfileBtn');

const ACTIVE_CHAT_KEY = 'chatbot_active_chat';

let currentChatId = localStorage.getItem(ACTIVE_CHAT_KEY);
let chatSessions = [];

async function readJsonResponse(response) {
    const contentType = response.headers.get('content-type') || '';
    const text = await response.text();
    if (contentType.includes('application/json')) {
        return text ? JSON.parse(text) : null;
    }
    return null;
}

function getToken() {
    return localStorage.getItem('chatbot_token');
}

function parseJwtPayload(token) {
    try {
        const payload = token.split('.')[1];
        const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(normalized));
    } catch (error) {
        return null;
    }
}

function extractDisplayName(token) {
    const payload = parseJwtPayload(token);
    const subject = payload?.sub || payload?.email || payload?.username;
    if (!subject || typeof subject !== 'string') {
        return 'User';
    }
    return subject.split('@')[0] || subject;
}

function syncHeaderProfile() {
    const token = getToken();
    if (!token) {
        return;
    }

    const payload = parseJwtPayload(token);
    const displayName = extractDisplayName(token);
    const email = payload?.sub || payload?.email || '';

    if (welcomeHeading) {
        welcomeHeading.textContent = `Welcome back, ${displayName}`;
    }
    if (openProfileBtn) {
        openProfileBtn.textContent = displayName.charAt(0).toUpperCase();
    }
    if (profileUsername) {
        profileUsername.value = displayName;
    }
    if (profileEmail) {
        profileEmail.value = email;
    }
}

function createMessageBubble(text, role) {
    const bubble = document.createElement('div');
    bubble.className = `message ${role} animate__animated animate__fadeInUp`;
    bubble.textContent = text;
    return bubble;
}

function createLoaderBubble() {
    const bubble = document.createElement('div');
    bubble.className = 'message ai';
    bubble.innerHTML = '<div class="loader-bubble"><span></span><span></span><span></span></div>';
    return bubble;
}

function appendMessage(text, role) {
    chatBox.appendChild(createMessageBubble(text, role));
    chatBox.scrollTop = chatBox.scrollHeight;
}

function renderEmptyState() {
    chatBox.innerHTML = '';
    const note = document.createElement('p');
    note.className = 'panel-error';
    note.style.color = 'var(--muted)';
    note.textContent = 'Start your first message to begin this chat.';
    chatBox.appendChild(note);
}

function setActiveChat(chatId) {
    currentChatId = chatId;
    if (chatId) {
        localStorage.setItem(ACTIVE_CHAT_KEY, chatId);
    } else {
        localStorage.removeItem(ACTIVE_CHAT_KEY);
    }
}

function renderSessions() {
    if (!chatList) {
        return;
    }

    chatList.innerHTML = '';
    if (!chatSessions.length) {
        const empty = document.createElement('p');
        empty.className = 'chat-session-empty';
        empty.textContent = 'No chats yet';
        chatList.appendChild(empty);
        return;
    }

    chatSessions.forEach((session) => {
        const row = document.createElement('div');
        row.className = `chat-session-item${session.id === currentChatId ? ' active' : ''}`;

        const content = document.createElement('div');
        content.className = 'chat-session-row';

        const selectButton = document.createElement('button');
        selectButton.type = 'button';
        selectButton.className = 'chat-session-select';
        selectButton.textContent = session.title || 'New Chat';
        selectButton.addEventListener('click', async () => {
            setActiveChat(session.id);
            renderSessions();
            await loadHistory(session.id);
            chatLayout?.classList.remove('sidebar-open');
        });

        const deleteButton = document.createElement('button');
        deleteButton.type = 'button';
        deleteButton.className = 'chat-session-delete';
        deleteButton.title = 'Delete chat';
        deleteButton.innerHTML = '<i class="ri-delete-bin-6-line"></i>';
        deleteButton.addEventListener('click', async (event) => {
            event.stopPropagation();
            await deleteChat(session.id);
        });

        content.appendChild(selectButton);
        content.appendChild(deleteButton);
        row.appendChild(content);
        chatList.appendChild(row);
    });
}

async function deleteChat(chatId) {
    const token = getToken();
    if (!token) {
        window.location.href = '/chatbot/';
        return;
    }

    const isConfirmed = window.confirm('Delete this chat permanently?');
    if (!isConfirmed) {
        return;
    }

    const response = await fetch(`${CHAT_API}/session/${chatId}`, {
        method: 'DELETE',
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    if (response.status === 401) {
        localStorage.removeItem('chatbot_token');
        window.location.href = '/chatbot/';
        return;
    }

    chatSessions = chatSessions.filter((session) => session.id !== chatId);
    if (currentChatId === chatId) {
        setActiveChat(chatSessions.length ? chatSessions[0].id : null);
    }

    if (!chatSessions.length) {
        await createNewChat();
    } else {
        renderSessions();
        await loadHistory(currentChatId);
    }
}

async function deactivateAccount() {
    const token = getToken();
    if (!token) {
        window.location.href = '/chatbot/';
        return;
    }

    const isConfirmed = window.confirm('Deactivate account? You will be logged out immediately.');
    if (!isConfirmed) {
        return;
    }

    const response = await fetch('/chatbot/api/auth/deactivate', {
        method: 'DELETE',
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    if (response.ok) {
        localStorage.removeItem('chatbot_token');
        localStorage.removeItem(ACTIVE_CHAT_KEY);
        window.location.href = '/chatbot/';
        return;
    }

    chatError.textContent = 'Unable to deactivate account right now. Please try again.';
}

function toggleSidebar() {
    if (!chatLayout) {
        return;
    }
    if (window.innerWidth <= 1024) {
        chatLayout.classList.toggle('sidebar-open');
        return;
    }
    chatLayout.classList.toggle('sidebar-collapsed');
}

function runIntroAnimation() {
    if (typeof anime === 'undefined') {
        return;
    }

    anime({
        targets: '.sidebar, .main-panel',
        translateY: [14, 0],
        opacity: [0, 1],
        duration: 520,
        easing: 'easeOutQuad'
    });

    anime({
        targets: '.menu-item, .chat-session-item',
        translateX: [-10, 0],
        opacity: [0, 1],
        delay: anime.stagger(45),
        duration: 360,
        easing: 'easeOutSine'
    });
}

async function loadSessions() {
    const token = getToken();
    if (!token) {
        window.location.href = '/chatbot/';
        return;
    }

    const response = await fetch(`${CHAT_API}/sessions`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    if (response.status === 401) {
        localStorage.removeItem('chatbot_token');
        window.location.href = '/chatbot/';
        return;
    }

    if (!response.ok) {
        chatError.textContent = 'Unable to load chats right now.';
        return;
    }

    const data = await readJsonResponse(response);
    chatSessions = Array.isArray(data) ? data : [];
    if (!chatSessions.length) {
        setActiveChat(null);
    } else if (!chatSessions.some((session) => session.id === currentChatId)) {
        setActiveChat(chatSessions[0].id);
    }
    renderSessions();
}

async function loadHistory(chatId = currentChatId) {
    const token = getToken();
    if (!token) {
        window.location.href = '/chatbot/';
        return;
    }

    if (!chatId) {
        renderEmptyState();
        return;
    }

    const response = await fetch(`${CHAT_API}/history/${chatId}`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    if (response.status === 401) {
        localStorage.removeItem('chatbot_token');
        window.location.href = '/chatbot/';
        return;
    }

    if (response.status === 404) {
        setActiveChat(null);
        await loadSessions();
        renderEmptyState();
        return;
    }

    if (!response.ok) {
        chatError.textContent = 'Unable to load chat history right now.';
        return;
    }

    const history = await readJsonResponse(response) || [];
    chatBox.innerHTML = '';
    history.forEach((item) => {
        appendMessage(item.userMessage, 'user');
        appendMessage(item.aiResponse, 'ai');
    });
    if (!history.length) {
        renderEmptyState();
    }
}

async function createNewChat() {
    const token = getToken();
    if (!token) {
        window.location.href = '/chatbot/';
        return null;
    }

    const response = await fetch(`${CHAT_API}/new`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    if (response.status === 401) {
        localStorage.removeItem('chatbot_token');
        window.location.href = '/chatbot/';
        return null;
    }

    if (!response.ok) {
        chatError.textContent = 'Unable to create a new chat right now.';
        return null;
    }

    const session = await readJsonResponse(response);
    if (!session?.id) {
        chatError.textContent = 'Unexpected response while creating chat.';
        return null;
    }
    chatSessions = [session, ...chatSessions.filter((item) => item.id !== session.id)];
    setActiveChat(session.id);
    renderSessions();
    renderEmptyState();
    chatInput?.focus();
    return session.id;
}

chatForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    chatError.textContent = '';

    const token = getToken();
    const message = chatInput.value.trim();

    if (!token) {
        window.location.href = '/chatbot/';
        return;
    }
    if (!message || message.length === 0) {
        chatError.textContent = 'Please enter a message before sending.';
        return;
    }

    if (!currentChatId) {
        const newChatId = await createNewChat();
        if (!newChatId) {
            return;
        }
    }

    appendMessage(message, 'user');
    chatInput.value = '';

    const loadingNode = createLoaderBubble();
    chatBox.appendChild(loadingNode);
    chatBox.scrollTop = chatBox.scrollHeight;

    try {
        const response = await fetch(`${CHAT_API}/send`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ message, chatId: currentChatId })
        });

        if (response.status === 401) {
            localStorage.removeItem('chatbot_token');
            window.location.href = '/chatbot/';
            return;
        }

        if (response.status === 404) {
            loadingNode.remove();
            chatError.textContent = 'Selected chat was not found. Please start a new chat.';
            setActiveChat(null);
            await loadSessions();
            return;
        }

        if (!response.ok) {
            loadingNode.remove();
            chatError.textContent = 'Unable to send message right now.';
            return;
        }

        const data = await readJsonResponse(response) || {};
        loadingNode.remove();
        appendMessage(data.aiResponse || 'No response', 'ai');

        if (data.chatId && data.chatId !== currentChatId) {
            setActiveChat(data.chatId);
        }
        await loadSessions();
        renderSessions();
    } catch (error) {
        loadingNode.remove();
        chatError.textContent = 'Failed to send message. Please try again.';
    }
});

logoutBtn?.addEventListener('click', () => {
    localStorage.removeItem('chatbot_token');
    window.location.href = '/chatbot/';
});

refreshBtn?.addEventListener('click', async () => {
    await loadSessions();
    await loadHistory(currentChatId);
    chatLayout?.classList.remove('sidebar-open');
});

newChatBtn?.addEventListener('click', async () => {
    await createNewChat();
    chatLayout?.classList.remove('sidebar-open');
});

sidebarToggle?.addEventListener('click', toggleSidebar);
mobileSidebarToggle?.addEventListener('click', toggleSidebar);
sidebarBackdrop?.addEventListener('click', () => {
    chatLayout?.classList.remove('sidebar-open');
});

deactivateBtn?.addEventListener('click', deactivateAccount);

window.addEventListener('resize', () => {
    if (window.innerWidth > 1024) {
        chatLayout?.classList.remove('sidebar-open');
    }
});

openProfileBtn?.addEventListener('click', () => {
    profileModal?.classList.remove('hidden');
});

closeProfileBtn?.addEventListener('click', () => {
    profileModal?.classList.add('hidden');
});

profileModal?.addEventListener('click', (event) => {
    if (event.target === profileModal) {
        profileModal.classList.add('hidden');
    }
});

saveProfileBtn?.addEventListener('click', () => {
    profileModal?.classList.add('hidden');
});

syncHeaderProfile();
runIntroAnimation();

(async function initChat() {
    await loadSessions();
    if (!currentChatId) {
        await createNewChat();
    }
    await loadHistory(currentChatId);
})();
