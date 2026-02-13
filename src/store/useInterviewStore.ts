
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';

export type Role =
    | 'frontend' | 'backend' | 'fullstack'
    | 'android' | 'ios' | 'react-native' | 'flutter'
    | 'devops' | 'sre' | 'cloud-architect'
    | 'data-engineer' | 'data-scientist' | 'ml-engineer'
    | 'security' | 'qa-automation' | 'game-dev' | 'blockchain'
    | 'embedded';

export type Level =
    | 'intern' | 'junior' | 'mid' | 'senior'
    | 'staff' | 'principal' | 'engineering-manager'
    | 'beginner' | 'professional' | 'master';

export type InterviewStep = 'setup' | 'intro' | 'calibration' | 'question' | 'coding' | 'review' | 'report';
export type MessageSender = 'user' | 'ai' | 'system';
export type InterviewMode = 'interview' | 'language_prep';
export type PrepPhase = 'theory' | 'exercise' | 'feedback' | 'transition' | 'end';

export interface Message {
    id: string;
    sender: MessageSender;
    text: string;
    timestamp: Date;
    isError?: boolean;
}

export interface CodeFile {
    id: string;
    name: string;
    language: string;
    content: string;
}

interface InterviewState {
    mode: InterviewMode;
    role: Role;
    level: Level;
    targetLanguage: string;
    step: InterviewStep;
    messages: Message[];
    files: CodeFile[];
    activeFileId: string;
    isVoiceEnabled: boolean;
    isAutoVoiceEnabled: boolean;
    voiceSpeed: number;
    editorFontSize: number;
    voiceMode: 'push-to-talk' | 'vad';
    aiState: 'idle' | 'thinking' | 'responding';
    sessionId: string;
    diagnostics: { line: number, message: string, severity: 'error' | 'warning' }[];
    submitTrigger: number;
    provider: string;
    apiKeys: Record<string, string>;

    // Language Prep Specific
    selectedTopics: string[];
    currentTopicIndex: number;
    currentPhase: PrepPhase;
    attemptCount: number;

    // Actions
    setProvider: (p: string) => void;
    setApiKey: (p: string, k: string) => void;
    triggerSubmit: () => void;
    setDiagnostics: (d: { line: number, message: string, severity: 'error' | 'warning' }[]) => void;
    setVoiceSpeed: (speed: number) => void;
    setEditorFontSize: (size: number) => void;
    setAutoVoice: (enabled: boolean) => void;
    setMode: (mode: InterviewMode) => void;
    setRole: (role: Role) => void;
    setLevel: (level: Level) => void;
    setTargetLanguage: (lang: string) => void;
    setStep: (step: InterviewStep) => void;
    addMessage: (message: Omit<Message, 'timestamp' | 'id'>) => void;
    addFile: (name: string, language: string) => void;
    removeFile: (id: string) => void;
    setActiveFile: (id: string) => void;
    updateFileContent: (id: string, content: string) => void;
    updateFileLanguage: (id: string, language: string) => void;
    toggleVoice: () => void;
    setVoiceMode: (mode: 'push-to-talk' | 'vad') => void;
    setAiState: (state: 'idle' | 'thinking' | 'responding') => void;
    resetInterview: () => void;

    // Prep Actions
    setSelectedTopics: (topics: string[]) => void;
    setCurrentTopicIndex: (index: number) => void;
    setCurrentPhase: (phase: PrepPhase) => void;
    setAttemptCount: (count: number | ((prev: number) => number)) => void;
    updateSessionState: (updates: any) => void;
}

const DEFAULT_FILES: Record<Role, CodeFile[]> = {
    frontend: [{ id: '1', name: 'App.tsx', language: 'typescript', content: '// React Frontend Component\nimport React from "react";\n' }],
    backend: [{ id: '1', name: 'server.ts', language: 'typescript', content: '// Backend API Handler\n' }],
    fullstack: [{ id: '1', name: 'main.ts', language: 'typescript', content: '// Fullstack Entry Point\n' }],
    android: [{ id: '1', name: 'MainActivity.kt', language: 'kotlin', content: '// Android Activity\n' }],
    ios: [{ id: '1', name: 'ContentView.swift', language: 'swift', content: '// SwiftUI View\n' }],
    'react-native': [{ id: '1', name: 'App.js', language: 'javascript', content: '// React Native App\n' }],
    flutter: [{ id: '1', name: 'main.dart', language: 'dart', content: '// Flutter Main\n' }],
    devops: [{ id: '1', name: 'Dockerfile', language: 'dockerfile', content: '# Docker Configuration\n' }],
    sre: [{ id: '1', name: 'script.py', language: 'python', content: '# Automation Script\n' }],
    'cloud-architect': [{ id: '1', name: 'main.tf', language: 'hcl', content: '# Terraform Configuration\n' }],
    'data-engineer': [{ id: '1', name: 'pipeline.py', language: 'python', content: '# Data Pipeline\n' }],
    'data-scientist': [{ id: '1', name: 'analysis.py', language: 'python', content: '# Data Analysis\n' }],
    'ml-engineer': [{ id: '1', name: 'model.py', language: 'python', content: '# ML Model\n' }],
    security: [{ id: '1', name: 'audit.py', language: 'python', content: '# Security Audit Script\n' }],
    'qa-automation': [{ id: '1', name: 'test.js', language: 'javascript', content: '// Automation Test\n' }],
    'game-dev': [{ id: '1', name: 'Game.cpp', language: 'cpp', content: '// Game Logic\n' }],
    blockchain: [{ id: '1', name: 'Contract.sol', language: 'solidity', content: '// Smart Contract\n' }],
    embedded: [{ id: '1', name: 'main.c', language: 'c', content: '// Embedded C Code\n' }],
};

export const useInterviewStore = create<InterviewState>()(
    persist(
        (set) => ({
            mode: 'interview',
            role: 'frontend',
            level: 'mid',
            targetLanguage: 'javascript',
            step: 'setup',
            messages: [],
            files: DEFAULT_FILES['frontend'],
            activeFileId: '1',
            isVoiceEnabled: false,
            isAutoVoiceEnabled: true,
            voiceSpeed: 1.0,
            editorFontSize: 14,
            voiceMode: 'push-to-talk',
            aiState: 'idle',
            sessionId: uuidv4(),
            diagnostics: [],
            submitTrigger: 0,
            provider: 'openai',
            apiKeys: { openai: '', gemini: '', local: 'http://localhost:8000' },

            // Prep Specific
            selectedTopics: [],
            currentTopicIndex: 0,
            currentPhase: 'theory',
            attemptCount: 0,

            setProvider: (provider) => set({ provider }),
            setApiKey: (provider, key) => set((state) => ({
                apiKeys: { ...state.apiKeys, [provider]: key }
            })),
            triggerSubmit: () => set((state) => ({ submitTrigger: state.submitTrigger + 1 })),
            setDiagnostics: (diagnostics) => set({ diagnostics }),
            setVoiceSpeed: (voiceSpeed) => set({ voiceSpeed }),
            setEditorFontSize: (editorFontSize) => set({ editorFontSize }),
            setAutoVoice: (isAutoVoiceEnabled) => set({ isAutoVoiceEnabled }),
            setMode: (mode) => set({ mode }),
            setRole: (role) => set({
                role,
                files: DEFAULT_FILES[role] || [{ id: '1', name: 'main.txt', language: 'plaintext', content: '' }],
                activeFileId: '1'
            }),
            setLevel: (level) => set({ level }),
            setTargetLanguage: (lang) => set({ targetLanguage: lang }),
            setStep: (step) => set({ step }),
            addMessage: (msg) => set((state) => ({
                messages: [...state.messages, { ...msg, id: uuidv4(), timestamp: new Date() }]
            })),
            addFile: (name, language) => set((state) => {
                const newFile = { id: uuidv4(), name, language, content: '' };
                return { files: [...state.files, newFile], activeFileId: newFile.id };
            }),
            removeFile: (id) => set((state) => {
                if (state.files.length <= 1) return state;
                const newFiles = state.files.filter(f => f.id !== id);
                return { files: newFiles, activeFileId: state.activeFileId === id ? newFiles[0].id : state.activeFileId };
            }),
            setActiveFile: (id) => set({ activeFileId: id }),
            updateFileContent: (id, content) => set((state) => ({
                files: state.files.map(f => f.id === id ? { ...f, content } : f)
            })),
            updateFileLanguage: (id, language) => set((state) => ({
                files: state.files.map(f => f.id === id ? { ...f, language } : f)
            })),
            toggleVoice: () => set((state) => ({ isVoiceEnabled: !state.isVoiceEnabled })),
            setVoiceMode: (mode) => set({ voiceMode: mode }),
            setAiState: (state) => set({ aiState: state }),
            resetInterview: () => set((state) => ({
                step: 'setup',
                messages: [],
                files: state.mode === 'interview'
                    ? DEFAULT_FILES[state.role]
                    : [{ id: '1', name: `exercise.${(state.targetLanguage?.toLowerCase() === 'python' ? 'py' : (state.targetLanguage?.toLowerCase() === 'javascript' ? 'js' : 'txt'))}`, language: state.targetLanguage?.toLowerCase() || 'plaintext', content: '' }],
                activeFileId: '1',
                aiState: 'idle',
                sessionId: uuidv4(),
                diagnostics: [],
                submitTrigger: 0,
                currentTopicIndex: 0,
                currentPhase: 'theory',
                attemptCount: 0
            })),

            setSelectedTopics: (selectedTopics) => set({ selectedTopics }),
            setCurrentTopicIndex: (currentTopicIndex) => set({ currentTopicIndex }),
            setCurrentPhase: (currentPhase) => set({ currentPhase }),
            setAttemptCount: (count) => set((state) => ({
                attemptCount: typeof count === 'function' ? count(state.attemptCount) : count
            })),
            updateSessionState: (updates: any) => set((state) => {
                const newState: Partial<InterviewState> = {};
                // Handle different key naming conventions if necessary
                if (updates.phase) newState.currentPhase = updates.phase;
                if (updates.attempt !== undefined) newState.attemptCount = updates.attempt;
                if (updates.topic_index !== undefined) newState.currentTopicIndex = updates.topic_index;
                return newState;
            }),
        }),
        {
            name: 'prepx27-interview-store',
            storage: createJSONStorage(() => localStorage),
        }
    )
);
