
import { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInterviewStore } from '../../store/useInterviewStore';
import PrepChat from './PrepChat';
import CodeEditor from '../editor/CodeEditor';
import { ArrowLeft, Settings, X, Key, Volume2, Type, BookOpen } from 'lucide-react';
import { Select } from '../../components/ui/Select';
import '../interview/InterviewWorkspace.css';

const PROVIDERS = [
    { label: 'OpenAI (GPT-4o)', value: 'openai' },
    { label: 'Google Gemini (Flash)', value: 'gemini' },
    { label: 'Local Backend (Mistral/Llama)', value: 'local' },
];

interface PrepWorkspaceProps {
    readOnly?: boolean;
}

export default function PrepWorkspace({ readOnly = false }: PrepWorkspaceProps) {
    const {
        targetLanguage, currentTopicIndex, selectedTopics,
        voiceSpeed, setVoiceSpeed, editorFontSize, setEditorFontSize,
        isAutoVoiceEnabled, setAutoVoice,
        provider, setProvider, apiKeys, setApiKey
    } = useInterviewStore();

    const navigate = useNavigate();
    const [showSettings, setShowSettings] = useState(false);
    const [showExitConfirm, setShowExitConfirm] = useState(false);
    const [showHelp, setShowHelp] = useState(false);

    const [leftWidth, setLeftWidth] = useState(450);
    const [isDragging, setIsDragging] = useState(false);
    const sidebarRef = useRef<HTMLDivElement>(null);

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
        <div className="workspace-container prep-mode">
            <div className="workspace-header">
                <div className="header-left">
                    <button className="ghost-btn" onClick={() => setShowExitConfirm(true)}>
                        <ArrowLeft size={16} className="mr-2" /> Exit Dojo
                    </button>
                </div>
                <div className="header-center">
                    <h1 className="header-title">
                        <BookOpen size={20} className="mr-2 text-purple-400" />
                        {targetLanguage?.toUpperCase()} MASTERY
                    </h1>
                </div>
                <div className="header-right">
                    <div className="topic-progress">
                        Topic {currentTopicIndex + 1} of 3: <strong>{selectedTopics[currentTopicIndex]}</strong>
                    </div>
                    <button className="ghost-btn icon-only" onClick={() => setShowSettings(true)}><Settings size={18} /></button>
                </div>
            </div>

            <div className="workspace-panels" style={{ cursor: isDragging ? 'col-resize' : 'default' }}>
                <div className="panel left-panel" style={{ width: leftWidth, flex: 'none' }} ref={sidebarRef}><PrepChat readOnly={readOnly} /></div>
                <div className={`resizer ${isDragging ? 'dragging' : ''}`} onMouseDown={startResizing} />
                <div className="panel right-panel"><CodeEditor readOnly={readOnly} /></div>
            </div>

            {showSettings && (
                <div className="modal-overlay">
                    <div className="modal-content" style={{ maxWidth: '500px' }}>
                        <div className="modal-header"><h3>Dojo Settings</h3><button className="close-btn" onClick={() => setShowSettings(false)}><X size={18} /></button></div>
                        <div className="modal-body">
                            <section className="settings-section">
                                <h4 className="section-title"><Key size={14} className="mr-2" /> AI Sensei</h4>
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
                                        <label htmlFor="auto-voice" style={{ fontSize: '0.8rem' }}>Auto-speak guidance</label>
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
                        <div className="modal-header"><h3>Exit Dojo?</h3></div>
                        <p className="p-4 text-sm text-slate-400">Your progress in this session will not be saved if you exit now.</p>
                        <div className="modal-footer"><button className="secondary-btn" onClick={() => setShowExitConfirm(false)}>Stay</button><button className="primary-btn" style={{ backgroundColor: '#ef4444' }} onClick={() => navigate('/prep')}>Exit</button></div>
                    </div>
                </div>
            )}

            {showHelp && (
                <div className="modal-overlay">
                    <div className="modal-content" style={{ maxWidth: '400px' }}>
                        <div className="modal-header"><h3>Language Dojo Help</h3><button className="close-btn" onClick={() => setShowHelp(false)}><X size={18} /></button></div>
                        <div className="modal-body">
                            <ul style={{ fontSize: '0.9rem', lineHeight: '1.6' }}>
                                <li><b>Theory:</b> AI explains a concept. Confirm when you're ready for the task.</li>
                                <li><b>Exercise:</b> Solve the task in the editor on the right.</li>
                                <li><b>Review:</b> Click 'Review Code' for feedback. Follow the attempt ladder!</li>
                                <li><b>Progression:</b> Complete 3 topics to finish the session.</li>
                            </ul>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
