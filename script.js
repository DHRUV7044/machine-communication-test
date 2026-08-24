document.addEventListener('DOMContentLoaded', () => {
    // Phase 1 Elements
    const btnTestBackend = document.getElementById('btn-test-backend');
    const btnTestTarget = document.getElementById('btn-test-target');
    const responseOutput = document.getElementById('response-output');

    // Phase 2 Elements
    const chatUsername = document.getElementById('chat-username');
    const chatMessage = document.getElementById('chat-message');
    const btnSendMessage = document.getElementById('btn-send-message');
    const chatMessagesList = document.getElementById('chat-messages-list');
    const chatStatus = document.getElementById('chat-status');

    let currentMessagesCount = -1;

    // Helper to update the response panel with activation effect
    function updateResponse(message) {
        responseOutput.textContent = message;
        responseOutput.classList.add('active');
    }

    // Event listener for Test Backend button
    btnTestBackend.addEventListener('click', () => {
        updateResponse('Backend test not implemented yet.');
    });

    // Event listener for Test Target button
    btnTestTarget.addEventListener('click', () => {
        updateResponse('Target machine test not implemented yet.');
    });

    // Helper to escape HTML for security (XSS prevention)
    function escapeHTML(str) {
        if (!str) return '';
        return str.replace(/[&<>'"]/g, 
            tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
        );
    }

    // Render messages in the chat UI
    function renderMessages(messages) {
        if (!messages || messages.length === 0) {
            chatMessagesList.innerHTML = '<div class="empty-messages">No messages yet.</div>';
            return;
        }

        const messageHTML = messages.map(msg => {
            const timeString = msg.timestamp 
                ? new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                : '';
            return `
                <div class="message-item" data-id="${escapeHTML(msg.id)}">
                    <div class="message-meta">
                        <span class="message-sender">${escapeHTML(msg.sender)}</span>
                        <span class="message-time">${escapeHTML(timeString)}</span>
                    </div>
                    <div class="message-content">${escapeHTML(msg.message)}</div>
                </div>
            `;
        }).join('');

        chatMessagesList.innerHTML = messageHTML;
        chatMessagesList.scrollTop = chatMessagesList.scrollHeight;
    }

    // Fetch messages from Vercel API
    async function fetchMessages() {
        try {
            const res = await fetch('/api/messages');
            if (!res.ok) {
                throw new Error('Failed to load messages');
            }
            const data = await res.json();
            const messages = data.messages || [];

            // Only re-render if message count or last message changed to avoid layout thrashing
            if (messages.length !== currentMessagesCount) {
                currentMessagesCount = messages.length;
                renderMessages(messages);
            }

            // Clear loading errors if we successfully load messages
            if (chatStatus.textContent === 'Unable to load messages') {
                updateChatStatus('', '');
            }
        } catch (error) {
            console.error('Error fetching messages:', error);
            updateChatStatus('Unable to load messages', 'error');
        }
    }

    // Update status text helper
    let statusTimeout;
    function updateChatStatus(text, className, duration = 0) {
        if (statusTimeout) {
            clearTimeout(statusTimeout);
        }
        
        chatStatus.textContent = text;
        chatStatus.className = 'chat-status-text';
        if (className) {
            chatStatus.classList.add(className);
        }

        if (duration > 0 && text) {
            statusTimeout = setTimeout(() => {
                chatStatus.textContent = '';
                chatStatus.className = 'chat-status-text';
            }, duration);
        }
    }

    // Send message to Vercel API
    async function sendMessage() {
        const sender = chatUsername.value.trim();
        const message = chatMessage.value.trim();

        if (!sender) {
            updateChatStatus('Please enter a username', 'error', 3000);
            chatUsername.focus();
            return;
        }
        if (!message) {
            updateChatStatus('Please enter a message', 'error', 3000);
            chatMessage.focus();
            return;
        }

        // Disable UI during send
        chatUsername.disabled = true;
        chatMessage.disabled = true;
        btnSendMessage.disabled = true;
        updateChatStatus('Sending...', 'sending');

        try {
            const res = await fetch('/api/messages', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ sender, message })
            });

            if (!res.ok) {
                throw new Error('Send failed');
            }

            // Success state
            updateChatStatus('Sent successfully', 'success', 2000);
            chatMessage.value = '';
            
            // Enable UI
            chatUsername.disabled = false;
            chatMessage.disabled = false;
            btnSendMessage.disabled = false;
            chatMessage.focus();

            // Refresh immediately
            await fetchMessages();
        } catch (error) {
            console.error('Error sending message:', error);
            updateChatStatus('Failed to send', 'error', 3000);
            
            // Enable UI
            chatUsername.disabled = false;
            chatMessage.disabled = false;
            btnSendMessage.disabled = false;
        }
    }

    // Event listeners
    btnSendMessage.addEventListener('click', sendMessage);
    chatMessage.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    // Polling setup
    let pollInterval;
    function startPolling() {
        if (!pollInterval) {
            pollInterval = setInterval(fetchMessages, 2000);
        }
    }

    function stopPolling() {
        if (pollInterval) {
            clearInterval(pollInterval);
            pollInterval = null;
        }
    }

    // Page visibility hook to pause polling when backgrounded
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            stopPolling();
        } else {
            fetchMessages();
            startPolling();
        }
    });

    // Initialize
    fetchMessages();
    startPolling();
});
