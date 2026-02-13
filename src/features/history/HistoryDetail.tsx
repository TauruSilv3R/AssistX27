
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useInterviewStore } from '../../store/useInterviewStore';
import InterviewWorkspace from '../interview/InterviewWorkspace';
import PrepWorkspace from '../prep/PrepWorkspace';
import axios from 'axios';

export default function HistoryDetail() {
    const { sessionId } = useParams();
    const { apiKeys, addMessage, resetInterview, setMode, setRole, setTargetLanguage, setLevel, setStep } = useInterviewStore();
    const [modeFound, setModeFound] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (sessionId) {
            const backendUrl = apiKeys['local'] || 'http://localhost:8000';
            axios.get(`${backendUrl}/sessions/${sessionId}`)
                .then(res => {
                    const data = res.data;
                    resetInterview();
                    if (data.session) {
                        const sMode = data.session.mode;
                        setModeFound(sMode);
                        setMode(sMode);
                        if (sMode === 'language_prep') {
                            setTargetLanguage(data.session.target_role_or_language);
                        } else {
                            setRole(data.session.target_role_or_language);
                        }
                        setLevel(data.session.level);
                        setStep('report');
                    }
                    if (data.messages) {
                        data.messages.forEach((msg: any) => {
                            addMessage({ sender: msg.sender, text: msg.content });
                        });
                    }
                    setLoading(false);
                })
                .catch(err => {
                    console.error("Failed to load history detail", err);
                    setLoading(false);
                });
        }
    }, [sessionId]);

    if (loading) return <div className="h-screen flex items-center justify-center bg-slate-950 text-white">Loading replay session...</div>;

    if (modeFound === 'language_prep') {
        return <PrepWorkspace readOnly={true} />;
    }

    return <InterviewWorkspace readOnly={true} />;
}
