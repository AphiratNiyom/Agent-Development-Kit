// DOM Elements
const chatForm = document.getElementById('chatForm');
const userInput = document.getElementById('userInput');
const chatHistory = document.getElementById('chatHistory');
const sendBtn = document.getElementById('sendBtn');
const themeToggle = document.getElementById('themeToggle');
const clearChatBtn = document.getElementById('clearChatBtn');

// Ollama API Configuration
const OLLAMA_API_URL = 'http://localhost:11434/api/chat';
const MODEL_NAME = 'scb10x/llama3.1-typhoon2-8b-instruct';

// Store Conversation Context (history)
let messages = [
    { role: 'system', content: 'You are a helpful, respectful, and honest assistant.' }
];

// Configure Marked.js (for markdown to HTML conversion)
marked.setOptions({
    breaks: true,
    gfm: true,
});

// Auto-resize textarea
userInput.addEventListener('input', function() {
    this.style.height = 'auto';
    this.style.height = (this.scrollHeight) + 'px';
    
    // Enable/disable send button
    if (this.value.trim() !== '') {
        sendBtn.disabled = false;
        sendBtn.style.background = 'var(--accent-color)';
        sendBtn.style.color = 'white';
    } else {
        sendBtn.disabled = true;
        sendBtn.style.background = 'var(--bg-primary)';
        sendBtn.style.color = 'var(--text-muted)';
    }
});

// Handle Enter to send (Shift+Enter for newline)
userInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (!sendBtn.disabled) {
            chatForm.dispatchEvent(new Event('submit'));
        }
    }
});

// Theme Toggle
themeToggle.addEventListener('click', () => {
    const root = document.documentElement;
    const currentTheme = root.getAttribute('data-theme') || 'dark';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    root.setAttribute('data-theme', newTheme);
    themeToggle.innerHTML = newTheme === 'dark' ? '<i class="ph ph-moon"></i>' : '<i class="ph ph-sun"></i>';
});

// Clear Chat
clearChatBtn.addEventListener('click', () => {
    // Keep only the system welcome message visually
    const systemWelcome = document.querySelector('.system-message');
    chatHistory.innerHTML = '';
    if(systemWelcome) chatHistory.appendChild(systemWelcome);

    // Reset history array
    messages = [
        { role: 'system', content: 'You are a helpful, respectful, and honest assistant.' }
    ];
});

// Create User Message Element
function appendUserMessage(text) {
    const div = document.createElement('div');
    div.className = 'message user-message';
    div.textContent = text; // Prevent XSS for user input
    chatHistory.appendChild(div);
    scrollToBottom();
}

// Create Bot Message Builder Element
function startBotMessage() {
    const div = document.createElement('div');
    div.className = 'message bot-message';
    div.innerHTML = `
        <div class="message-avatar"><i class="ph ph-wind"></i></div>
        <div class="message-content markdown-body">
            <div class="typing-indicator">
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
                <div class="typing-dot"></div>
            </div>
        </div>
    `;
    chatHistory.appendChild(div);
    scrollToBottom();
    return div.querySelector('.message-content');
}

function scrollToBottom() {
    chatHistory.scrollTop = chatHistory.scrollHeight;
}

// Handle Form Submit
chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const text = userInput.value.trim();
    if (!text) return;
    
    // 1. Process User Input
    appendUserMessage(text);
    messages.push({ role: 'user', content: text });
    
    userInput.value = '';
    userInput.style.height = 'auto';
    sendBtn.disabled = true;
    sendBtn.style.background = 'var(--bg-primary)';
    userInput.disabled = true; // disable input while generating
    
    // 2. Prepare Bot Message Container
    const botContentArea = startBotMessage();
    let botResponse = "";
    
    try {
        // 3. Call Ollama API iteratively
        const response = await fetch(OLLAMA_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: MODEL_NAME,
                messages: messages,
                stream: true
            })
        });

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        
        botContentArea.innerHTML = ''; // Clear typing indicator

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            // value is a Uint8Array containing JSON strings split by newlines
            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');
            
            for (const line of lines) {
                if (line.trim() !== '') {
                    try {
                        const data = JSON.parse(line);
                        if (data.message && data.message.content) {
                            botResponse += data.message.content;
                            // Parse markdown on the fly
                            botContentArea.innerHTML = marked.parse(botResponse);
                            scrollToBottom();
                        }
                    } catch (err) {
                        console.error("Error parsing JSON chunk:", err);
                    }
                }
            }
        }

        // Add to history
        messages.push({ role: 'assistant', content: botResponse });

    } catch (error) {
        console.error('Fetch Error:', error);
        botContentArea.innerHTML = `<span style="color: #ef4444;">Error: Cannot connect to local Ollama server. Please ensure Ollama is running and CORS is configured if needed.</span>`;
    } finally {
        // Re-enable input
        userInput.disabled = false;
        userInput.focus();
    }
});
