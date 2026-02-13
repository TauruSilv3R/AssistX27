
import { useState, useRef, useEffect } from 'react';
import { Send, Mic, MicOff, Volume2, VolumeX, Bot, User, Award, CheckCircle, TrendingUp } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import 'highlight.js/styles/github-dark.css';
import { useInterviewStore } from '../../store/useInterviewStore';
import { callInterviewAI, getSessionDetails } from '../../services/interviewAi';
import VideoWidget from '../interview/VideoWidget';
import { useNavigate } from 'react-router-dom';
import '../interview/InterviewChat.css';

declare global {
    interface Window {
        SpeechRecognition: any;
        webkitSpeechRecognition: any;
    }
}

interface PrepChatProps {
    readOnly?: boolean;
}

export default function PrepChat({ readOnly = false }: PrepChatProps) {
    const navigate = useNavigate();
    const {
        messages, addMessage, aiState, setAiState,
        level, targetLanguage,
        files,
        isVoiceEnabled, toggleVoice, sessionId,
        voiceSpeed, isAutoVoiceEnabled, submitTrigger,
        provider, apiKeys,
        selectedTopics, currentTopicIndex, currentPhase, attemptCount,
        setCurrentPhase, setAttemptCount, setCurrentTopicIndex,
        updateSessionState // Added this
    } = useInterviewStore();

    const [input, setInput] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [streamingText, setStreamingText] = useState<string | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const recognitionRef = useRef<any>(null);
    const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
    interface SessionSummary {
        session_rating: number;
        strengths: string[];
        improvement_points: string[];
        weakest_topic: string;
        next_focus: string;
        youtube_query: string;
        notes?: string;
    }

    const [summaryData, setSummaryData] = useState<SessionSummary | null>(null);
    const [showSummary, setShowSummary] = useState(false);
    const welcomeTriggered = useRef(false);
    const processingRef = useRef(false);

    // AUTO-SCROLL
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'auto' });

        // Auto-voice handling
        const lastMsg = messages[messages.length - 1];
        if (isAutoVoiceEnabled && lastMsg && lastMsg.sender === 'ai' && !readOnly) {
            handleSpeak(lastMsg.id, lastMsg.text);
        }
    }, [messages, isAutoVoiceEnabled, readOnly]);

    // HANDLE EXTERNAL SUBMIT (From CodeEditor)
    useEffect(() => {
        if (submitTrigger > 0 && !readOnly) {
            // We signal submission to the AI.
            // The backend Agent will decide if this warrants a phase change.
            const context = files.map(f => `File: ${f.name}\n\`\`\`${f.language}\n${f.content}\n\`\`\``).join('\n\n');
            handleSend("Please review my current code and provide feedback:\n\n" + context);
        }
    }, [submitTrigger]);

    // AUTO-WELCOME TRIGGER (If first entry)
    useEffect(() => {
        if (messages.length === 0 && !readOnly && !welcomeTriggered.current) {
            welcomeTriggered.current = true;
            handleSend("(No input) Start session", true);
        }
    }, [messages.length, readOnly]);

    // SYNC STATE ON MOUNT (Production Ready Robustness)
    useEffect(() => {
        if (provider === 'local' && sessionId && !readOnly) {
            const baseUrl = apiKeys['local'] || 'http://localhost:8000';
            // Call service to get details
            // Since callInterviewAI is async and handles things, we do a separate fetch here
            // But Wait, getSessionDetails is now exported.
            // We need to fetch it.
            // But wait, callInterviewAI is in services/interviewAi.ts which exports getSessionDetails ONLY IF I ADDED IT.
            // I added it in Step 59.

            // Dynamic import to avoid circular dep if any? No, direct import is fine.
            // But since getSessionDetails is async:
            (async () => {
                const data = await getSessionDetails(sessionId, baseUrl);
                if (data && data.session) {
                    updateSessionState({
                        phase: data.session.current_phase,
                        attempt: data.session.attempt_count,
                        topic_index: data.session.current_topic_index
                    });
                }
            })();
        }
    }, [sessionId, provider, readOnly]);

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
        let cleanText = text
            .replace(/\[CODE_UPDATE\][\s\S]*?\[\/CODE_UPDATE\]/g, ' [Updating Editor] ')
            .replace(/\[VIDEO:.*?\]/g, ' [Video Suggestion] ')
            .replace(/\[STATE_UPDATE_JSON\][\s\S]*?\[\/STATE_UPDATE_JSON\]/g, '') // Silent update
            .replace(/\[SESSION_SUMMARY_JSON\][\s\S]*?\[\/SESSION_SUMMARY_JSON\]/g, '')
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

    const parseInstructions = (text: string) => {
        let cleanText = text;

        // 1. Session Summary
        if (cleanText.includes('[SESSION_SUMMARY_JSON]')) {
            try {
                const jsonMatch = cleanText.match(/\[SESSION_SUMMARY_JSON]([\s\S]*?)\[\/SESSION_SUMMARY_JSON]/);
                if (jsonMatch && jsonMatch[1]) {
                    const data = JSON.parse(jsonMatch[1]);
                    setSummaryData(data);
                    setShowSummary(true);
                    cleanText = cleanText.replace(/\[SESSION_SUMMARY_JSON][\s\S]*?\[\/SESSION_SUMMARY_JSON]/, '');
                }
            } catch (e) {
                console.error("Failed to parse session summary JSON", e);
            }
        }

        // 2. State Updates (NEW)
        if (cleanText.includes('[STATE_UPDATE_JSON]')) {
            try {
                const match = cleanText.match(/\[STATE_UPDATE_JSON]([\s\S]*?)\[\/STATE_UPDATE_JSON]/);
                if (match && match[1]) {
                    const updates = JSON.parse(match[1]);
                    // Update Store
                    updateSessionState(updates);
                    // Hide from message
                    cleanText = cleanText.replace(/\[STATE_UPDATE_JSON][\s\S]*?\[\/STATE_UPDATE_JSON]/, '');
                }
            } catch (e) {
                console.error("Failed to parse state update JSON", e);
            }
        }

        return cleanText.trim();
    };

    const handleSend = async (overrideText?: string, isHidden: boolean = false) => {
        const userText = (overrideText || input).trim();
        if (!userText || aiState !== 'idle' || processingRef.current || (readOnly && !overrideText)) return;

        processingRef.current = true;
        if (!isHidden) {
            addMessage({ sender: 'user', text: userText });
        }
        if (!overrideText) setInput('');

        setAiState('thinking');
        setStreamingText('');

        try {
            const activeFileId = useInterviewStore.getState().activeFileId;
            const codeContext = files.find(f => f.id === activeFileId)?.content || "";

            const response = await callInterviewAI(
                [...messages, { id: 'temp-user-msg', sender: 'user', text: userText, timestamp: new Date() }],
                codeContext, 'frontend', level, 'language_prep', targetLanguage, sessionId,
                provider, apiKeys[provider] || '',
                (chunk) => {
                    setAiState('responding');
                    setStreamingText(chunk);
                },
                selectedTopics, currentTopicIndex, currentPhase, attemptCount
            );

            if (response && response.text) {
                let finalAiText = response.text;

                // Handle Instructions (Sync, Summary)
                finalAiText = parseInstructions(finalAiText);

                // Handle Code Updates
                if (finalAiText.includes('[CODE_UPDATE]')) {
                    const regex = /\[CODE_UPDATE\]([\s\S]*?)\[\/CODE_UPDATE\]/;
                    const match = finalAiText.match(regex);
                    if (match && match[1]) {
                        useInterviewStore.getState().updateFileContent(activeFileId, match[1].trim());
                        finalAiText = finalAiText.replace(regex, "\n*[Code updated in editor]*\n");
                    }
                }

                // Handle Issues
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
        // Hide JSON blocks if they leak
        let cleanText = text
            .replace(/\[STATE_UPDATE_JSON\][\s\S]*?\[\/STATE_UPDATE_JSON\]/g, '')
            .replace(/\[SESSION_SUMMARY_JSON\][\s\S]*?\[\/SESSION_SUMMARY_JSON\]/g, '');

        const videoMatch = cleanText.match(/\[VIDEO: (.*?)\]/);
        const videoQuery = videoMatch ? videoMatch[1] : null;
        cleanText = cleanText.replace(/\[VIDEO: .*?\]/g, "");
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
                    <div className="chat-input-surface">
                        <textarea
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                            placeholder="Ask Sensei a question..."
                            disabled={aiState !== 'idle'}
                        />
                        <div className="input-controls">
                            <button className={`control-btn ${isVoiceEnabled ? 'active' : ''}`} onClick={() => toggleVoice()}>
                                {isVoiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                            </button>
                            <div className="input-actions-right">
                                <button className={`mic-btn ${isListening ? 'listening' : ''}`} onMouseDown={() => recognitionRef.current?.start()} onMouseUp={() => recognitionRef.current?.stop()} title="Hold to Speak">
                                    {isListening ? <Mic size={18} /> : <MicOff size={18} />}
                                </button>
                                <button className="send-btn" onClick={() => handleSend()} disabled={!input.trim() || aiState !== 'idle'}><Send size={18} /></button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {showSummary && (
                <div className="modal-overlay">
                    <div className="modal-content summary-modal">
                        <div className="summary-header">
                            <Award className="award-icon" size={48} />
                            <h2>Session <span className="text-highlight">Complete</span></h2>
                        </div>

                        <div className="summary-status-row">
                            <div className="stat-item">
                                <span className="stat-label">Rating</span>
                                <span className="stat-val">{summaryData?.session_rating || '-'}</span>
                            </div>
                            <div className="stat-item">
                                <span className="stat-label">Focus</span>
                                <span className="stat-val">{summaryData?.weakest_topic || 'General'}</span>
                            </div>
                        </div>

                        <div className="summary-grid">
                            <div className="summary-section">
                                <h3><CheckCircle className="text-green-400" size={16} /> Strengths</h3>
                                <ul>
                                    {summaryData?.strengths?.map((s, i) => <li key={i}>{s}</li>) || <li>No data</li>}
                                </ul>
                            </div>
                            <div className="summary-section">
                                <h3><TrendingUp className="text-blue-400" size={16} /> Improvements</h3>
                                <ul>
                                    {summaryData?.improvement_points?.map((s, i) => <li key={i}>{s}</li>) || <li>No data</li>}
                                </ul>
                            </div>
                        </div>

                        <div className="summary-footer">
                            <div className="weakest-topic">
                                <p style={{ fontSize: '0.8rem', color: '#71717a', marginBottom: '0.5rem' }}>Recommended Resource:</p>
                                <a href={`https://www.youtube.com/results?search_query=${encodeURIComponent(summaryData?.youtube_query || targetLanguage + ' programming context')}`} target="_blank" className="yt-link" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#ef4444', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 600 }}>
                                    <Volume2 size={16} /> Watch: {summaryData?.next_focus || 'Tutorial'}
                                </a>
                            </div>
                            <button className="proceed-btn" onClick={() => navigate(`/prep`)}>
                                Return to Language Page
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
