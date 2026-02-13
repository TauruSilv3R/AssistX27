import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Settings, X, Loader2 } from 'lucide-react';
import { callAI } from '../services/ai';
import './AIChat.css';

interface Message {
    id: string;
    text: string;
    sender: 'user' | 'ai';
    timestamp: Date;
    isError?: boolean;
}

type AIProvider = 'openai' | 'anthropic' | 'gemini';

export function AIChat() {
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            text: "Hello! I'm your AI assistant. How can I help you today?",
            sender: 'ai',
            timestamp: new Date()
        }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [showSettings, setShowSettings] = useState(false);

    // Settings state
    const [apiKey, setApiKey] = useState('');
    const [provider, setProvider] = useState<AIProvider>('openai');

    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Load settings from local storage
        const storedKey = localStorage.getItem('ai_api_key');
        const storedProvider = localStorage.getItem('ai_provider') as AIProvider;
        if (storedKey) setApiKey(storedKey);
        if (storedProvider) setProvider(storedProvider);
    }, []);

    useEffect(() => {
        // Scroll to bottom
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const handleSaveSettings = () => {
        localStorage.setItem('ai_api_key', apiKey);
        localStorage.setItem('ai_provider', provider);
        setShowSettings(false);
    };

    const sendMessage = async () => {
        if (!input.trim()) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            text: input,
            sender: 'user',
            timestamp: new Date()
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setLoading(true);

        try {
            const response = await callAI(userMessage.text, apiKey, provider);

            const aiMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: response.error ? `Error: ${response.error}` : response.text,
                sender: 'ai',
                timestamp: new Date(),
                isError: !!response.error
            };

            setMessages(prev => [...prev, aiMessage]);
        } catch (error) {
            console.error('Error sending message:', error);
            const errorMessage: Message = {
                id: (Date.now() + 1).toString(),
                text: "Sorry, something went wrong processing your request.",
                sender: 'ai',
                timestamp: new Date(),
                isError: true
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="ai-chat-container">
            <div className="ai-chat-header">
                <div className="header-left">
                    <Bot className="ai-icon" />
                    <h2>AI Assistant</h2>
                </div>
                <button
                    className="settings-btn"
                    onClick={() => setShowSettings(true)}
                    title="AI Settings"
                >
                    <Settings size={20} />
                </button>
            </div>

            <div className="messages-area">
                {messages.map(msg => (
                    <div key={msg.id} className={`message ${msg.sender} ${msg.isError ? 'error' : ''}`}>
                        <div className="message-icon">
                            {msg.sender === 'ai' ? <Bot size={18} /> : <User size={18} />}
                        </div>
                        <div className="message-content">
                            <p>{msg.text}</p>
                            <span className="timestamp">
                                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="message ai typing">
                        <div className="message-icon"><Bot size={18} /></div>
                        <div className="message-content">
                            <span className="typing-dot"></span>
                            <span className="typing-dot"></span>
                            <span className="typing-dot"></span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <div className="input-area">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                    placeholder={apiKey ? "Type your message..." : "Enter API key in settings to start chatting (simulated mode active)"}
                    disabled={loading}
                />
                <button onClick={sendMessage} disabled={loading || !input.trim()}>
                    {loading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
                </button>
            </div>

            {showSettings && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-header">
                            <h3>AI Configuration</h3>
                            <button className="close-btn" onClick={() => setShowSettings(false)}>
                                <X size={20} />
                            </button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>Provider</label>
                                <select
                                    value={provider}
                                    onChange={(e) => setProvider(e.target.value as AIProvider)}
                                >
                                    <option value="openai">OpenAI (GPT-3.5)</option>
                                    <option value="anthropic">Anthropic (Claude)</option>
                                    <option value="gemini">Google Gemini</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label>API Key</label>
                                <input
                                    type="password"
                                    value={apiKey}
                                    onChange={(e) => setApiKey(e.target.value)}
                                    placeholder={`Enter your ${provider} API key`}
                                />
                                <p className="help-text">Your key is stored locally in your browser.</p>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button
                                className="save-btn"
                                onClick={handleSaveSettings}
                            >
                                Save Settings
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
