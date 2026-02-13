
import { useState, useRef, useEffect } from 'react';
import { Send, Mic, MicOff, Volume2, VolumeX, Bot, User } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';
import { useInterviewStore } from '../../store/useInterviewStore';
import { callInterviewAI } from '../../services/interviewAi';
import VideoWidget from './VideoWidget';
import './InterviewChat.css';

declare global {
    interface Window {
        SpeechRecognition: any;
        webkitSpeechRecognition: any;
    }
}

interface InterviewChatProps {
    readOnly?: boolean;
}

export default function InterviewChat({ readOnly = false }: InterviewChatProps) {
    const {
        messages, addMessage, aiState, setAiState,
        role, level,
        files,
        isVoiceEnabled, toggleVoice, sessionId,
        voiceSpeed, isAutoVoiceEnabled, submitTrigger,
        provider, apiKeys
    } = useInterviewStore();

    const [input, setInput] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [streamingText, setStreamingText] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const recognitionRef = useRef<any>(null);
    const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
    const welcomeTriggered = useRef(false);
    const processingRef = useRef(false);

    // AUTO-SCROLL
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });
        const lastMsg = messages[messages.length - 1];
        if (isAutoVoiceEnabled && lastMsg && lastMsg.sender === 'ai' && !readOnly) {
            handleSpeak(lastMsg.id, lastMsg.text);
        }
    }, [messages, isAutoVoiceEnabled, readOnly]);

    // HANDLE EXTERNAL SUBMIT (From CodeEditor)
    useEffect(() => {
        if (submitTrigger > 0 && !readOnly) {
            const context = files.map(f => `File: ${f.name}\n\`\`\`${f.language}\n${f.content}\n\`\`\``).join('\n\n');
            handleSend("Please review my current code and provide feedback:\n\n" + context);
        }
    }, [submitTrigger]);

    // AUTO-WELCOME TRIGGER (If first entry)
    useEffect(() => {
        if (messages.length === 0 && !readOnly && !welcomeTriggered.current) {
            welcomeTriggered.current = true;
            handleSend("(No input) Start session");
        }
    }, []);

    // Speech Recognition Setup
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = false;
            recognitionRef.current.interimResults = true;
            recognitionRef.current.lang = 'en-US';
            recognitionRef.current.onresult = (e: any) => {
                let transcript = '';
                for (let i = e.resultIndex; i < e.results.length; i++) transcript += e.results[i][0].transcript;
                if (e.results[0].isFinal) setInput(p => (p + ' ' + transcript).trim());
            };
            recognitionRef.current.onstart = () => setIsListening(true);
            recognitionRef.current.onend = () => setIsListening(false);
            recognitionRef.current.onerror = () => setIsListening(false);
        }
    }, []);

    const handleSpeak = (msgId: string, text: string) => {
        window.speechSynthesis.cancel();
        const cleanText = text
            .replace(/\[CODE_UPDATE\][\s\S]*?\[\/CODE_UPDATE\]/g, ' [Updating Editor] ')
            .replace(/\[VIDEO:.*?\]/g, ' [Video Suggestion] ')
            .replace(/```[\s\S]*?```/g, ' [Code Block] ')
            .replace(/[*#`_]/g, '')
            .replace(/\[.*?\]\(.*?\)/g, '$1');

        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.rate = voiceSpeed;
        utterance.onstart = () => setSpeakingMsgId(msgId);
        utterance.onend = () => setSpeakingMsgId(null);
        utterance.onerror = () => setSpeakingMsgId(null);
        window.speechSynthesis.speak(utterance);
    };

    const stopSpeaking = () => {
        window.speechSynthesis.cancel();
        setSpeakingMsgId(null);
    }

    const handleSend = async (overrideText?: string) => {
        const userText = (overrideText || input).trim();
        if (!userText || aiState !== 'idle' || processingRef.current || (readOnly && !overrideText)) return;

        processingRef.current = true;
        addMessage({ sender: 'user', text: userText });
        if (!overrideText) setInput('');

        setAiState('thinking');
        setStreamingText('');

        try {
            const activeFileId = useInterviewStore.getState().activeFileId;
            const codeContext = files.find(f => f.id === activeFileId)?.content || "";

            const response = await callInterviewAI(
                [...messages, { id: 'temp-user-msg', sender: 'user', text: userText, timestamp: new Date() }],
                codeContext, role, level, 'interview', undefined, sessionId,
                provider, apiKeys[provider] || '',
                (chunk) => {
                    setAiState('responding');
                    setStreamingText(chunk);
                }
            );

            if (response && response.text) {
                let finalAiText = response.text;

                if (finalAiText.includes('[CODE_UPDATE]')) {
                    const regex = /\[CODE_UPDATE\]([\s\S]*?)\[\/CODE_UPDATE\]/;
                    const match = finalAiText.match(regex);
                    if (match && match[1]) {
                        useInterviewStore.getState().updateFileContent(activeFileId, match[1].trim());
                        finalAiText = finalAiText.replace(regex, "\n*[Code updated in editor]*\n");
                    }
                }

                if (finalAiText.includes('[ISSUE')) {
                    const issueRegex = /\[ISSUE line=(\d+)\]([\s\S]*?)\[\/ISSUE\]/g;
                    const issues: any[] = [];
                    let match;
                    while ((match = issueRegex.exec(finalAiText)) !== null) {
                        issues.push({ line: parseInt(match[1]), message: match[2].trim(), severity: 'error' });
                    }
                    if (issues.length > 0) {
                        useInterviewStore.getState().setDiagnostics(issues);
                        finalAiText = finalAiText.replace(issueRegex, "");
                    }
                }

                addMessage({ sender: 'ai', text: finalAiText });
            }
        } catch (e) {
            addMessage({ sender: 'system', text: 'Error interacting with AI.' });
        } finally {
            setAiState('idle');
            setStreamingText(null);
            processingRef.current = false;
        }
    };

    const renderMarkdown = (text: string) => {
        const videoMatch = text.match(/\[VIDEO: (.*?)\]/);
        const videoQuery = videoMatch ? videoMatch[1] : null;
        const cleanText = text.replace(/\[VIDEO: .*?\]/g, "");
        return (
            <>
                <ReactMarkdown rehypePlugins={[rehypeHighlight]}>{cleanText}</ReactMarkdown>
                {videoQuery && <VideoWidget query={videoQuery} />}
            </>
        );
    };

    return (
        <div className="chat-container">
            <div className="chat-messages">
                {messages.map((msg) => (
                    <div key={msg.id} className={`message ${msg.sender}`}>
                        <div className="avatar">{msg.sender === 'ai' ? <Bot size={16} /> : <User size={16} />}</div>
                        <div className="content markdown-body">
                            {msg.sender === 'user' ? msg.text : (
                                <>
                                    {renderMarkdown(msg.text)}
                                    <div className="message-actions">
                                        <button className={`msg-action-btn ${speakingMsgId === msg.id ? 'stop' : ''}`} onClick={() => speakingMsgId === msg.id ? stopSpeaking() : handleSpeak(msg.id, msg.text)}>
                                            {speakingMsgId === msg.id ? <VolumeX size={12} /> : <Volume2 size={12} />}
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                ))}
                {streamingText && (
                    <div className="message ai">
                        <div className="avatar"><Bot size={16} /></div>
                        <div className="content markdown-body">{renderMarkdown(streamingText + (aiState === 'responding' ? '▌' : ''))}</div>
                    </div>
                )}
                {aiState === 'thinking' && !streamingText && (
                    <div className="message ai typing">
                        <div className="avatar"><Bot size={16} /></div>
                        <div className="content"><span className="typing-dot"></span><span className="typing-dot"></span><span className="typing-dot"></span></div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {!readOnly && (
                <div className="chat-input-area">
                    <div className="chat-controls">
                        <button className={`control-btn ${isVoiceEnabled ? 'active' : ''}`} onClick={() => toggleVoice()}>
                            {isVoiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                        </button>
                    </div>
                    <div className="input-wrapper">
                        <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }} placeholder="Ask a question..." disabled={aiState !== 'idle'} />
                    </div>
                    <div className="action-buttons">
                        <button className={`mic-btn ${isListening ? 'listening' : ''}`} onMouseDown={() => recognitionRef.current?.start()} onMouseUp={() => recognitionRef.current?.stop()} title="Hold to Speak">
                            {isListening ? <Mic size={18} /> : <MicOff size={18} />}
                        </button>
                        <button className="send-btn" onClick={() => handleSend()} disabled={!input.trim() || aiState !== 'idle'}><Send size={18} /></button>
                    </div>
                </div>
            )}
        </div>
    );
}
