
import { useState, useRef, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { useInterviewStore } from '../../store/useInterviewStore';
import { Select } from '../../components/ui/Select';
import './CodeEditor.css';
import { Save, Plus, X, FileCode } from 'lucide-react';

const ALL_LANGUAGES = [
    { label: 'JavaScript', value: 'javascript' },
    { label: 'TypeScript', value: 'typescript' },
    { label: 'Python', value: 'python' },
    { label: 'Java', value: 'java' },
    { label: 'C#', value: 'csharp' },
    { label: 'C++', value: 'cpp' },
    { label: 'C', value: 'c' },
    { label: 'Go', value: 'go' },
    { label: 'Rust', value: 'rust' },
    { label: 'Swift', value: 'swift' },
    { label: 'Kotlin', value: 'kotlin' },
    { label: 'PHP', value: 'php' },
    { label: 'Ruby', value: 'ruby' },
    { label: 'Dart', value: 'dart' },
    { label: 'SQL', value: 'sql' },
    { label: 'HTML', value: 'html' },
    { label: 'CSS', value: 'css' },
    { label: 'JSON', value: 'json' },
    { label: 'Markdown', value: 'markdown' },
    { label: 'Shell', value: 'shell' },
    { label: 'Dockerfile', value: 'dockerfile' },
];

interface CodeEditorProps {
    readOnly?: boolean;
}

export default function CodeEditor({ readOnly = false }: CodeEditorProps) {
    const {
        files, activeFileId,
        addFile, removeFile, setActiveFile, updateFileContent, updateFileLanguage,
        mode, diagnostics, editorFontSize, triggerSubmit
    } = useInterviewStore();

    const activeFile = files.find(f => f.id === activeFileId) || files[0];
    const [isAddingFile, setIsAddingFile] = useState(false);
    const [newFileName, setNewFileName] = useState('');
    const editorRef = useRef<any>(null);
    const monacoRef = useRef<any>(null);

    const handleEditorDidMount = (editor: any, monaco: any) => {
        editorRef.current = editor;
        monacoRef.current = monaco;
    };

    useEffect(() => {
        if (editorRef.current && monacoRef.current && activeFile) {
            const markers = diagnostics.map((d: any) => ({
                startLineNumber: d.line,
                startColumn: 1,
                endLineNumber: d.line,
                endColumn: 1000,
                message: d.message,
                severity: monacoRef.current.MarkerSeverity.Error,
            }));
            const model = editorRef.current.getModel();
            if (model) {
                monacoRef.current.editor.setModelMarkers(model, 'owner', markers);
            }
        }
    }, [diagnostics, activeFileId, activeFile]);

    const handleEditorChange = (value: string | undefined) => {
        if (activeFileId && !readOnly) {
            updateFileContent(activeFileId, value || '');
        }
    };

    const handleLanguageChange = (lang: string) => {
        if (activeFileId && !readOnly) {
            updateFileLanguage(activeFileId, lang);
        }
    };

    const handleAddFile = () => {
        if (newFileName.trim() && !readOnly) {
            const ext = newFileName.split('.').pop()?.toLowerCase();
            let lang = 'plaintext';
            if (ext === 'js') lang = 'javascript';
            else if (ext === 'ts' || ext === 'tsx') lang = 'typescript';
            else if (ext === 'py') lang = 'python';
            else if (ext === 'java') lang = 'java';
            else if (ext === 'cpp' || ext === 'c') lang = 'cpp';
            addFile(newFileName, lang);
            setIsAddingFile(false);
            setNewFileName('');
        }
    };

    return (
        <div className={`editor-container ${readOnly ? 'read-only' : ''}`}>
            <div className="tabs-bar">
                <div className="tabs-list">
                    {files.map(file => (
                        <div key={file.id} className={`tab-item ${file.id === activeFileId ? 'active' : ''}`} onClick={() => setActiveFile(file.id)}>
                            <FileCode size={14} className="tab-icon" />
                            <span className="tab-name">{file.name}</span>
                            {files.length > 1 && !readOnly && (
                                <button className="close-tab" onClick={(e) => { e.stopPropagation(); removeFile(file.id); }}><X size={12} /></button>
                            )}
                        </div>
                    ))}
                    {!isAddingFile && !readOnly && (
                        <button className="add-tab-btn" onClick={() => setIsAddingFile(true)}><Plus size={16} /></button>
                    )}
                    {isAddingFile && (
                        <div className="new-file-input">
                            <input type="text" value={newFileName} onChange={(e) => setNewFileName(e.target.value)} placeholder="filename.ext" onKeyDown={(e) => e.key === 'Enter' && handleAddFile()} autoFocus />
                            <button onClick={handleAddFile}><Plus size={14} /></button>
                            <button onClick={() => setIsAddingFile(false)}><X size={14} /></button>
                        </div>
                    )}
                </div>
            </div>

            {!readOnly && (
                <div className="editor-header">
                    <div className="language-group" style={{ minWidth: '180px' }}>
                        <Select value={activeFile?.language || 'plaintext'} onChange={(val) => handleLanguageChange(val)} options={ALL_LANGUAGES} placeholder="Language" />
                    </div>
                    <div className="editor-actions">
                        <button className="submit-btn" onClick={triggerSubmit}>
                            <Save size={16} /> {mode === 'language_prep' ? 'REVIEW CODE' : 'SUBMIT SOLUTION'}
                        </button>
                    </div>
                </div>
            )}

            <div className="monaco-wrapper">
                <Editor
                    height="100%"
                    language={activeFile?.language || 'plaintext'}
                    value={activeFile?.content || ''}
                    theme="vs-dark"
                    onMount={handleEditorDidMount}
                    onChange={handleEditorChange}
                    options={{
                        minimap: { enabled: false },
                        fontSize: editorFontSize,
                        padding: { top: 16 },
                        automaticLayout: true,
                        scrollBeyondLastLine: false,
                        fontFamily: "'JetBrains Mono', monospace",
                        renderLineHighlight: 'none',
                        readOnly: readOnly,
                    }}
                />
            </div>
        </div>
    );
}
