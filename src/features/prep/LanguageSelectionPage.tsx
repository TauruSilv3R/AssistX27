
import { useNavigate } from 'react-router-dom';
import { Terminal, ChevronRight, ArrowLeft } from 'lucide-react';
import './PrepStyles.css';

const LANGUAGES = [
    { id: 'python', name: 'Python', level: 'Senior' },
    { id: 'javascript', name: 'JavaScript', level: 'Mid' },
    { id: 'typescript', name: 'TypeScript', level: 'Mid' },
    { id: 'go', name: 'Go', level: 'Beginner' },
    { id: 'rust', name: 'Rust', level: 'Beginner' },
];

export default function LanguageSelectionPage() {
    const navigate = useNavigate();

    return (
        <div className="prep-container">
            <div className="prep-nav">
                <button className="back-btn" onClick={() => navigate('/')}>
                    <ArrowLeft size={16} /> Dashboard
                </button>
            </div>

            <header className="prep-header">
                <h1 className="prep-title">Language Universe</h1>
                <p className="prep-subtitle">Choose a language to explore its training curriculum.</p>
            </header>

            <div className="language-list">
                {LANGUAGES.map((lang) => (
                    <div key={lang.id} className="language-item" onClick={() => navigate(`/prep/${lang.id}`)}>
                        <div className="lang-item-left">
                            <Terminal size={16} className="lang-icon-small" />
                            <div className="lang-item-info">
                                <h3>{lang.name}</h3>
                            </div>
                        </div>

                        <div className="lang-item-right">
                            <span className="lang-item-stat">{lang.level}</span>
                            <ChevronRight size={14} />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
