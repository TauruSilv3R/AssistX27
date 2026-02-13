
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useInterviewStore } from '../../store/useInterviewStore';
import './HistoryPage.css';
import { ArrowLeft, FileText, Code, Trash2, Star } from 'lucide-react';

interface Session {
    id: string;
    created_at: string;
    mode: string;
    target_role_or_language: string;
    level: string;
    rating?: string;
}

export default function HistoryPage() {
    const navigate = useNavigate();
    const { apiKeys } = useInterviewStore();
    const [sessions, setSessions] = useState<Session[]>([]);
    const [loading, setLoading] = useState(true);

    const backendUrl = apiKeys['local'] || 'http://localhost:8000';

    const fetchSessions = async () => {
        try {
            const res = await axios.get(`${backendUrl}/sessions`);
            setSessions(res.data.sessions);
        } catch (error) {
            console.error("Failed to load history", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSessions();
    }, [backendUrl]);

    const handleDelete = async (id: string, e: React.MouseEvent) => {
        e.stopPropagation();
        if (!window.confirm("Are you sure you want to delete this session?")) return;

        try {
            await axios.delete(`${backendUrl}/sessions/${id}`);
            setSessions(sessions.filter(s => s.id !== id));
        } catch (error) {
            alert("Failed to delete session");
            console.error(error);
        }
    };

    const formatDate = (dateStr: string) => {
        try {
            return new Date(dateStr).toLocaleDateString();
        } catch (e) {
            return "Unknown Date";
        }
    };

    return (
        <div className="landing-container" style={{ display: 'block', overflowY: 'auto' }}>
            <div className="history-header">
                <button className="ghost-btn" onClick={() => navigate('/')}>
                    <ArrowLeft size={16} className="mr-2" /> Back to Home
                </button>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 600 }}>Training History</h1>
                <div style={{ width: '80px' }}></div>
            </div>

            <div className="history-content">
                {loading ? (
                    <div style={{ textAlign: 'center', marginTop: '4rem' }}>Loading logs...</div>
                ) : sessions.length === 0 ? (
                    <div style={{ textAlign: 'center', marginTop: '4rem', color: '#94a3b8' }}>
                        <FileText size={48} style={{ margin: '0 auto 1rem', opacity: 0.5 }} />
                        <p>No training logs found on local backend.</p>
                        <p style={{ fontSize: '0.9rem' }}>Ensure your backend is running at {backendUrl}.</p>
                    </div>
                ) : (
                    <div className="history-grid">
                        {sessions.map(session => (
                            <div
                                key={session.id}
                                className="session-card"
                                onClick={() => navigate(`/history/${session.id}`)}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                    <span className={`card-badge ${session.mode === 'interview' ? 'interview' : 'prep'}`}>
                                        {session.mode === 'interview' ? 'Mock Interview' : 'Language Dojo'}
                                    </span>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
                                            {formatDate(session.created_at)}
                                        </span>
                                        <button
                                            className="delete-card-btn"
                                            onClick={(e) => handleDelete(session.id, e)}
                                            title="Delete Log"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                                <h3 className="session-role">
                                    {session.target_role_or_language}
                                </h3>
                                <div className="session-meta">
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span>{session.level}</span>
                                        {session.rating && (
                                            <div style={{ display: 'flex', color: '#f59e0b' }}>
                                                {[...Array(Number(session.rating))].map((_, i) => (
                                                    <Star key={i} size={12} fill="#f59e0b" />
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                    <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <Code size={14} /> Replay
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
