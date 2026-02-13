
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useInterviewStore } from '../../store/useInterviewStore';
import { Select } from '../../components/ui/Select';
import type { Role, Level } from '../../store/useInterviewStore';
import './LandingPage.css';
import { Briefcase, Code, Terminal, History } from 'lucide-react';

const ROLES: { label: string; value: Role }[] = [
    { label: 'Frontend Engineer', value: 'frontend' },
    { label: 'Backend Engineer', value: 'backend' },
    { label: 'Full Stack Engineer', value: 'fullstack' },
    { label: 'Android Developer', value: 'android' },
    { label: 'iOS Developer', value: 'ios' },
    { label: 'React Native Developer', value: 'react-native' },
    { label: 'Flutter Developer', value: 'flutter' },
    { label: 'DevOps Engineer', value: 'devops' },
    { label: 'Site Reliability Engineer (SRE)', value: 'sre' },
    { label: 'Cloud Architect', value: 'cloud-architect' },
    { label: 'Data Engineer', value: 'data-engineer' },
    { label: 'Data Scientist', value: 'data-scientist' },
    { label: 'Machine Learning Engineer', value: 'ml-engineer' },
    { label: 'Security Engineer', value: 'security' },
    { label: 'QA / Automation Engineer', value: 'qa-automation' },
    { label: 'Game Developer (C++)', value: 'game-dev' },
    { label: 'Blockchain Developer', value: 'blockchain' },
    { label: 'Embedded Systems Engineer', value: 'embedded' },
];

// Interview Levels (Filtered)
const INTERVIEW_LEVELS_FILTERED: { label: string; value: Level }[] = [
    { label: 'Intern / Student', value: 'intern' },
    { label: 'Junior (0-2 years)', value: 'junior' },
    { label: 'Mid-Level (3-5 years)', value: 'mid' },
    { label: 'Senior (5+ years)', value: 'senior' },
];

export default function LandingPage() {
    const navigate = useNavigate();

    const [selectedRole, setSelectedRole] = useState<Role>('frontend');
    const [selectedLevel, setSelectedLevel] = useState<Level>('mid');

    const handleStartInterviewSafe = () => {
        useInterviewStore.getState().setMode('interview');
        useInterviewStore.getState().setRole(selectedRole);
        useInterviewStore.getState().setLevel(selectedLevel);
        useInterviewStore.getState().resetInterview();
        useInterviewStore.getState().setStep('intro');
        navigate('/interview');
    };

    return (
        <div className="landing-container">
            <div className="landing-nav">
                <div className="nav-spacer"></div>
                <button className="nav-link" onClick={() => navigate('/history')}>
                    <History size={18} className="mr-2" /> Prep History
                </button>
            </div>

            <div className="hero-section">
                <h1 className="main-title">
                    <Terminal className="logo-icon" size={40} />
                    PrepX27 <span className="text-highlight">Interview Coach</span>
                </h1>
                <p className="subtitle">Master technical interviews or deep-dive into language mastery with AI.</p>

                <div className="cards-grid">
                    {/* CARD 1: MOCK INTERVIEW */}
                    <div className="setup-card">
                        <div className="card-header">
                            <Briefcase className="card-icon" size={24} />
                            <h2>Mock Interview</h2>
                        </div>
                        <p className="card-desc">Simulate a real job interview for a specific role.</p>

                        <div className="form-group">
                            <label>Target Role</label>
                            <Select
                                value={selectedRole}
                                onChange={(val) => setSelectedRole(val as Role)}
                                options={ROLES}
                                placeholder="Select Role"
                            />
                        </div>

                        <div className="form-group">
                            <label>Experience Level</label>
                            <Select
                                value={selectedLevel}
                                onChange={(val) => setSelectedLevel(val as Level)}
                                options={INTERVIEW_LEVELS_FILTERED}
                                placeholder="Select Level"
                            />
                        </div>

                        <button className="start-btn" onClick={handleStartInterviewSafe}>
                            Start Interview Session
                        </button>
                    </div>

                    {/* CARD 2: LANGUAGE PREP */}
                    <div className="setup-card">
                        <div className="card-header">
                            <Code className="card-icon" size={24} />
                            <h2>Language Prep</h2>
                        </div>
                        <p className="card-desc">Deep dive into syntax, idioms, and best practices through a structured curriculum.</p>

                        <div className="prep-promo">
                            <ul className="promo-list">
                                <li>✓ Structured Topic Mastery</li>
                                <li>✓ Strict Attempt Ladder</li>
                                <li>✓ Local AI Guidance</li>
                            </ul>
                        </div>

                        <button className="start-btn secondary" onClick={() => navigate('/prep')}>
                            Explore Language Dojo
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
