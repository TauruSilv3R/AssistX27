
import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useInterviewStore } from '../../store/useInterviewStore';
import InterviewChat from './InterviewChat';
import CodeEditor from '../editor/CodeEditor';
import { ArrowLeft, Settings, X, Key, HelpCircle, Star, Volume2, Type } from 'lucide-react';
import Timer from './Timer';
import { Select } from '../../components/ui/Select';
import './InterviewWorkspace.css';

const PROVIDERS = [
    { label: 'OpenAI (GPT-4o)', value: 'openai' },
    { label: 'Google Gemini (Flash)', value: 'gemini' },
    { label: 'Local Backend (Mistral/Llama)', value: 'local' },
];

interface InterviewWorkspaceProps {
    readOnly?: boolean;
}

export default function InterviewWorkspace({ readOnly = false }: InterviewWorkspaceProps) {
    const { sessionId } = useParams();
    const {
        step, role,
        voiceSpeed, setVoiceSpeed, editorFontSize, setEditorFontSize,
        isAutoVoiceEnabled, setAutoVoice,
        provider, setProvider, apiKeys, setApiKey
    } = useInterviewStore();

    const navigate = useNavigate();
    const isTimerActive = !readOnly;
    const [rating, setRating] = useState<string | null>(null);

    const handleRate = async (val: string) => {
        setRating(val);
        const backendUrl = apiKeys['local'] || 'http://localhost:8000';
        try {
            await fetch(`${backendUrl}/sessions/${sessionId}/rate?rating=${val}`, { method: 'PATCH' });
        } catch (err) { console.error("Failed to save rating", err); }
    };

    useEffect(() => {
        return () => {
            if (!readOnly && sessionId) {
                const backendUrl = apiKeys['local'] || 'http://localhost:8000';
                fetch(`${backendUrl}/sessions/${sessionId}/terminate`, { method: 'POST' }).catch(() => { });
            }
        };
    }, [sessionId, readOnly, apiKeys]);

    const [leftWidth, setLeftWidth] = useState(450);
    const [isDragging, setIsDragging] = useState(false);
    const sidebarRef = useRef<HTMLDivElement>(null);

    const [showSettings, setShowSettings] = useState(false);
    const [showExitConfirm, setShowExitConfirm] = useState(false);
    const [showHelp, setShowHelp] = useState(false);

    const startResizing = useCallback(() => setIsDragging(true), []);
    const stopResizing = useCallback(() => setIsDragging(false), []);
    const resize = useCallback((e: any) => { if (isDragging) setLeftWidth(e.clientX); }, [isDragging]);

    useEffect(() => {
        window.addEventListener('mousemove', resize);
        window.addEventListener('mouseup', stopResizing);
        return () => {
            window.removeEventListener('mousemove', resize);
            window.removeEventListener('mouseup', stopResizing);
        };
    }, [resize, stopResizing]);

    return (
        <div className="workspace-container">
            <div className="workspace-header">
                <div className="header-left">
                    <button className="ghost-btn" onClick={() => readOnly ? navigate('/history') : setShowExitConfirm(true)}>
                        <ArrowLeft size={16} className="mr-2" /> {readOnly ? 'Back' : 'Exit'}
                    </button>
                </div>
                <h1 className="header-title">
                    <span style={{ opacity: 0.7, marginRight: '8px' }}>PrepX27</span>
                    {role.charAt(0).toUpperCase() + role.slice(1)} Interview
                </h1>
                <div className="header-right">
                    {!readOnly && <Timer isActive={isTimerActive} />}
                    <button className="ghost-btn icon-only" onClick={() => setShowHelp(true)}><HelpCircle size={18} /></button>
                    {!readOnly && <button className="ghost-btn icon-only" onClick={() => setShowSettings(true)}><Settings size={18} /></button>}
                    <div className={`status-indicator ml-2`}>
                        <span className={`status-dot ${readOnly || step === 'setup' ? 'inactive' : 'active'}`}></span>
                        {readOnly ? 'REVIEW' : step.toUpperCase()}
                    </div>
                </div>
            </div>

            <div className="workspace-panels" style={{ cursor: isDragging ? 'col-resize' : 'default' }}>
                <div className="panel left-panel" style={{ width: leftWidth, flex: 'none' }} ref={sidebarRef}><InterviewChat readOnly={readOnly} /></div>
                <div className={`resizer ${isDragging ? 'dragging' : ''}`} onMouseDown={startResizing} />
                <div className="panel right-panel"><CodeEditor readOnly={readOnly} /></div>
            </div>

            {showSettings && (
                <div className="modal-overlay">
                    <div className="modal-content" style={{ maxWidth: '500px' }}>
                        <div className="modal-header"><h3>Settings</h3><button className="close-btn" onClick={() => setShowSettings(false)}><X size={18} /></button></div>
                        <div className="modal-body">
                            <section className="settings-section">
                                <h4 className="section-title"><Key size={14} className="mr-2" /> AI Provider</h4>
                                <span className="settings-hint">Configure your AI engine below.</span>
                                <Select value={provider} onChange={setProvider} options={PROVIDERS} placeholder="Select AI" />
                                <div className="input-with-icon mt-2">
                                    <input type={provider === 'local' ? 'text' : 'password'} value={apiKeys[provider] || ''} onChange={(e) => setApiKey(provider, e.target.value)} placeholder="API Key or URL" />
                                </div>
                            </section>
                            <div className="settings-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '1rem' }}>
                                <section className="settings-section">
                                    <h4 className="section-title"><Volume2 size={14} className="mr-2" /> Voice</h4>
                                    <input type="range" min="0.5" max="2.0" step="0.1" value={voiceSpeed} onChange={(e) => setVoiceSpeed(parseFloat(e.target.value))} style={{ width: '100%' }} />
                                    <div className="flex items-center gap-2 mt-2">
                                        <input type="checkbox" checked={isAutoVoiceEnabled} onChange={(e) => setAutoVoice(e.target.checked)} id="auto-voice" />
                                        <label htmlFor="auto-voice" style={{ fontSize: '0.8rem' }}>Auto-speak answers</label>
                                    </div>
                                </section>
                                <section className="settings-section">
                                    <h4 className="section-title"><Type size={14} className="mr-2" /> Editor</h4>
                                    <input type="number" min="10" max="30" value={editorFontSize} onChange={(e) => setEditorFontSize(parseInt(e.target.value))} style={{ width: '100%', padding: '4px', background: 'rgba(255,255,255,0.05)', color: 'white', border: '1px solid rgba(255,255,255,0.1)' }} />
                                </section>
                            </div>
                        </div>
                        <div className="modal-footer"><button className="secondary-btn" onClick={() => setShowSettings(false)}>Close</button><button className="primary-btn" onClick={() => setShowSettings(false)}>Done</button></div>
                    </div>
                </div>
            )}

            {showExitConfirm && (
                <div className="modal-overlay">
                    <div className="modal-content" style={{ maxWidth: '300px' }}>
                        <div className="modal-header"><h3>End Session?</h3></div>
                        <div className="modal-footer"><button className="secondary-btn" onClick={() => setShowExitConfirm(false)}>Stay</button><button className="primary-btn" style={{ backgroundColor: '#ef4444' }} onClick={() => navigate('/history')}>Exit</button></div>
                    </div>
                </div>
            )}

            {showHelp && (
                <div className="modal-overlay">
                    <div className="modal-content" style={{ maxWidth: '400px' }}>
                        <div className="modal-header"><h3>Mock Interview Help</h3><button className="close-btn" onClick={() => setShowHelp(false)}><X size={18} /></button></div>
                        <div className="modal-body">
                            <ul style={{ fontSize: '0.9rem', lineHeight: '1.6' }}>
                                <li>The AI will act as a senior technical interviewer.</li>
                                <li>Answer questions clearly and use the code editor for solutions.</li>
                                <li>The session is timed to simulate real-world constraints.</li>
                                <li>Click 'Submit Solution' in the editor to let the interviewer review your work.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            )}

            {readOnly && (
                <div className="rating-overlay" style={{ position: 'fixed', bottom: '20px', right: '20px', background: 'rgba(0,0,0,0.8)', padding: '12px 20px', borderRadius: '30px', border: '1px solid #f59e0b', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Was this session helpful?</span>
                    {[1, 2, 3, 4, 5].map(num => (
                        <Star key={num} size={20} onClick={() => handleRate(num.toString())} style={{ cursor: 'pointer', fill: num <= Number(rating || 0) ? '#f59e0b' : 'transparent', color: num <= Number(rating || 0) ? '#f59e0b' : '#94a3b8' }} />
                    ))}
                </div>
            )}
        </div>
    );
}
