import { useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useInterviewStore } from '../../store/useInterviewStore';
import './PrepStyles.css';

interface Topic {
    id: string;
    name: string;
    difficulty: string;
}

interface TopicGroup {
    name: string;
    range: string;
    topics: Topic[];
}

interface LanguageData {
    name: string;
    description: string;
    whyLearn: string[];
    ecosystem: string;
    rowGroups: TopicGroup[];
}

const LANGUAGE_DATA: Record<string, LanguageData> = {
    python: {
        name: 'Python',
        description: 'Python is a high-level, interpreted programming language known for its simplicity, readability, and vast ecosystem.',
        whyLearn: [
            'Clean and readable syntax',
            'Large standard library',
            'Massive ecosystem (Django, Flask, Pandas, NumPy, FastAPI)',
            'Dominant in AI & data science'
        ],
        ecosystem: 'Widely used in web development, data science, automation, AI/ML, scripting, and backend systems.',
        rowGroups: [
            {
                name: 'Programming Fundamentals',
                range: 'Absolute Beginner → Beginner',
                topics: [
                    { id: 'py-f-1', name: 'What is Python? Installation & Setup', difficulty: 'Beginner' },
                    { id: 'py-f-2', name: 'Running Python (Interpreter vs Script)', difficulty: 'Beginner' },
                    { id: 'py-f-3', name: 'print() and Basic Output', difficulty: 'Beginner' },
                    { id: 'py-f-4', name: 'Variables & Naming Rules', difficulty: 'Beginner' },
                    { id: 'py-f-5', name: 'Data Types (int, float, str, bool)', difficulty: 'Beginner' },
                    { id: 'py-f-6', name: 'Type Conversion', difficulty: 'Beginner' },
                    { id: 'py-f-7', name: 'User Input (input function)', difficulty: 'Beginner' },
                    { id: 'py-f-8', name: 'Arithmetic Operators', difficulty: 'Beginner' },
                    { id: 'py-f-9', name: 'Comparison Operators', difficulty: 'Beginner' },
                    { id: 'py-f-10', name: 'Logical Operators', difficulty: 'Beginner' },
                    { id: 'py-f-11', name: 'If / Elif / Else Statements', difficulty: 'Beginner' },
                    { id: 'py-f-12', name: 'Nested Conditions', difficulty: 'Beginner' },
                    { id: 'py-f-13', name: 'While Loop', difficulty: 'Beginner' },
                    { id: 'py-f-14', name: 'For Loop', difficulty: 'Beginner' },
                    { id: 'py-f-15', name: 'Range Function', difficulty: 'Beginner' },
                    { id: 'py-f-16', name: 'Basic Loop Patterns', difficulty: 'Beginner' },
                    { id: 'py-f-17', name: 'Break & Continue', difficulty: 'Beginner' }
                ]
            },
            {
                name: 'Core Python Programming',
                range: 'Beginner → Junior',
                topics: [
                    { id: 'py-c-1', name: 'Functions (Defining & Calling)', difficulty: 'Beginner' },
                    { id: 'py-c-2', name: 'Function Parameters & Return Values', difficulty: 'Beginner' },
                    { id: 'py-c-3', name: 'Default & Keyword Arguments', difficulty: 'Junior' },
                    { id: 'py-c-4', name: 'Variable Scope (Global vs Local)', difficulty: 'Junior' },
                    { id: 'py-c-5', name: 'Strings Deep Dive', difficulty: 'Junior' },
                    { id: 'py-c-6', name: 'String Methods', difficulty: 'Junior' },
                    { id: 'py-c-7', name: 'Lists (Creation & Access)', difficulty: 'Beginner' },
                    { id: 'py-c-8', name: 'List Methods', difficulty: 'Junior' },
                    { id: 'py-c-9', name: 'List Comprehension', difficulty: 'Junior' },
                    { id: 'py-c-10', name: 'Tuples', difficulty: 'Junior' },
                    { id: 'py-c-11', name: 'Sets', difficulty: 'Junior' },
                    { id: 'py-c-12', name: 'Dictionaries', difficulty: 'Junior' },
                    { id: 'py-c-13', name: 'Dictionary Methods', difficulty: 'Junior' },
                    { id: 'py-c-14', name: 'Nested Data Structures', difficulty: 'Junior' },
                    { id: 'py-c-15', name: 'Basic Exception Handling (try/except)', difficulty: 'Junior' }
                ]
            },
            {
                name: 'Intermediate & OOP',
                range: 'Junior → Senior',
                topics: [
                    { id: 'py-i-1', name: 'Object-Oriented Programming Basics', difficulty: 'Senior' },
                    { id: 'py-i-2', name: 'Classes & Objects', difficulty: 'Senior' },
                    { id: 'py-i-3', name: 'Constructors (init)', difficulty: 'Senior' },
                    { id: 'py-i-4', name: 'Instance vs Class Variables', difficulty: 'Senior' },
                    { id: 'py-i-5', name: 'Inheritance', difficulty: 'Senior' },
                    { id: 'py-i-6', name: 'Method Overriding', difficulty: 'Senior' },
                    { id: 'py-i-7', name: 'Encapsulation', difficulty: 'Senior' },
                    { id: 'py-i-8', name: 'Polymorphism', difficulty: 'Senior' },
                    { id: 'py-i-9', name: 'Magic Methods (str, repr)', difficulty: 'Senior' },
                    { id: 'py-i-10', name: 'Modules & Import System', difficulty: 'Junior' },
                    { id: 'py-i-11', name: 'Packages', difficulty: 'Junior' },
                    { id: 'py-i-12', name: 'Virtual Environments', difficulty: 'Senior' },
                    { id: 'py-i-13', name: 'File Handling (read/write)', difficulty: 'Junior' },
                    { id: 'py-i-14', name: 'Context Managers (with statement)', difficulty: 'Senior' },
                    { id: 'py-i-15', name: 'Lambda Functions', difficulty: 'Junior' },
                    { id: 'py-i-16', name: 'Map / Filter / Reduce', difficulty: 'Senior' },
                    { id: 'py-i-17', name: 'Generators', difficulty: 'Senior' },
                    { id: 'py-i-18', name: 'Iterators', difficulty: 'Senior' }
                ]
            },
            {
                name: 'Advanced & Professional Python',
                range: 'Senior → Master',
                topics: [
                    { id: 'py-a-1', name: 'Decorators', difficulty: 'Professional' },
                    { id: 'py-a-2', name: 'Async Programming (async/await)', difficulty: 'Professional' },
                    { id: 'py-a-3', name: 'Multithreading', difficulty: 'Professional' },
                    { id: 'py-a-4', name: 'Multiprocessing', difficulty: 'Professional' },
                    { id: 'py-a-5', name: 'Memory Management & GC', difficulty: 'Professional' },
                    { id: 'py-a-6', name: 'Type Hinting', difficulty: 'Professional' },
                    { id: 'py-a-7', name: 'Testing with pytest', difficulty: 'Professional' },
                    { id: 'py-a-8', name: 'Performance Optimization', difficulty: 'Professional' },
                    { id: 'py-a-9', name: 'Design Patterns in Python', difficulty: 'Professional' },
                    { id: 'py-a-10', name: 'Python Internals', difficulty: 'Master' }
                ]
            }
        ]
    },
    javascript: {
        name: 'JavaScript',
        description: 'The heartbeat of the modern web. From interactive frontends to high-performance servers with Node.js.',
        whyLearn: [
            'Only language that runs natively in the browser',
            'Fullstack capability with Node.js',
            'Vibrant ecosystem of frameworks like React and Next.js'
        ],
        ecosystem: 'Dominated by React, Vue, and Angular. Supported by a massive NPM registry of over 1.3 million packages.',
        rowGroups: [
            {
                name: 'Foundations',
                range: 'Junior → Mid',
                topics: [
                    { id: 'js-1', name: 'Scope & Closures', difficulty: 'Mid' },
                    { id: 'js-4', name: 'ES6+ Syntax', difficulty: 'Junior' },
                    { id: 'js-8', name: 'DOM Manipulation', difficulty: 'Junior' },
                    { id: 'js-9', name: 'Error Handling', difficulty: 'Junior' }
                ]
            },
            {
                name: 'Modern JS',
                range: 'Mid → Senior',
                topics: [
                    { id: 'js-3', name: 'Asynchronous Event Loop', difficulty: 'Senior' },
                    { id: 'js-5', name: 'Functional Concepts', difficulty: 'Mid' },
                    { id: 'js-7', name: 'Promises & Async/Await', difficulty: 'Mid' }
                ]
            },
            {
                name: 'Advanced',
                range: 'Senior +',
                topics: [
                    { id: 'js-2', name: 'Prototypal Inheritance', difficulty: 'Senior' },
                    { id: 'js-6', name: 'Memory Management', difficulty: 'Senior' }
                ]
            }
        ]
    }
};

export default function TopicSelectionPage() {
    const { languageId } = useParams();
    const navigate = useNavigate();

    const data = useMemo(() => LANGUAGE_DATA[languageId || 'python'] || LANGUAGE_DATA.python, [languageId]);
    const [selected, setSelected] = useState<string[]>([]);

    const toggleTopic = (topicName: string) => {
        if (selected.includes(topicName)) {
            setSelected(selected.filter((t: string) => t !== topicName));
        } else if (selected.length < 3) {
            setSelected([...selected, topicName]);
        }
    };

    const handleStart = () => {
        if (selected.length !== 3) return;

        // Atomic update to prevent race conditions
        useInterviewStore.setState(() => ({
            mode: 'language_prep',
            targetLanguage: data.name,
            selectedTopics: selected,
            level: 'professional',
            step: 'intro',
            messages: [],
            files: [{
                id: '1',
                name: `exercise.${(data.name.toLowerCase() === 'python' ? 'py' : (data.name.toLowerCase() === 'javascript' ? 'js' : 'txt'))}`,
                language: data.name.toLowerCase() || 'plaintext',
                content: ''
            }],
            activeFileId: '1',
            aiState: 'idle',
            sessionId: Date.now().toString(),
            diagnostics: [],
            submitTrigger: 0,
            currentTopicIndex: 0,
            currentPhase: 'theory',
            attemptCount: 0
        }));

        navigate('/prep-session');
    };


    return (
        <div className="prep-container">
            <div className="prep-nav">
                <button className="back-btn" onClick={() => navigate('/prep')}>
                    <ArrowLeft size={16} /> Languages
                </button>
            </div>

            <div className="language-detail-layout">
                <div className="detail-sidebar">
                    <div className="lang-hero">
                        <h1>{data.name}</h1>
                        <p className="description">{data.description}</p>
                    </div>

                    <div className="info-section">
                        <h4>Why Learn {data.name}?</h4>
                        <ul>
                            {data.whyLearn.map((item: string, i: number) => <li key={i}>{item}</li>)}
                        </ul>
                    </div>

                    <div className="info-section">
                        <h4>Ecosystem</h4>
                        <p>{data.ecosystem}</p>
                    </div>

                    <div className="selection-status">
                        <div className="status-label">
                            Selected Topics
                        </div>
                        <div className="selected-tags">
                            {selected.length === 0 && <span className="placeholder">Pick 3 topics...</span>}
                            {selected.map((t: string) => <span key={t} className="selected-tag">{t}</span>)}
                        </div>

                        <button
                            className="start-session-btn"
                            disabled={selected.length !== 3}
                            onClick={handleStart}
                        >
                            Start Structured Training
                        </button>
                    </div>
                </div>

                <div className="topic-grid-area">
                    <h2>Training Curriculum</h2>
                    <p className="grid-intro">Select three specialized topics for your personalized session.</p>

                    <div className="curriculum-rows">
                        {data.rowGroups.map((group: TopicGroup, idx: number) => (
                            <div key={idx} className="topic-row-container">
                                <div className="row-header">
                                    <span>{group.name}</span>
                                    <span className="row-diff-range">{group.range}</span>
                                </div>
                                <div className="topics-row-grid">
                                    {group.topics.map((topic: Topic) => (
                                        <div
                                            key={topic.id}
                                            className={`topic-item ${selected.includes(topic.name) ? 'active' : ''} ${selected.length >= 3 && !selected.includes(topic.name) ? 'disabled' : ''}`}
                                            onClick={() => toggleTopic(topic.name)}
                                        >
                                            <div className="topic-name">{topic.name}</div>
                                            <div className="diff-badge">{topic.difficulty}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
