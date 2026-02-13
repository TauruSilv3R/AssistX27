
import axios from 'axios';
import type { Role, Level, Message, InterviewMode, PrepPhase } from '../store/useInterviewStore';

interface AIResponse {
    text: string;
    error?: string;
    isSimulated?: boolean;
}

export const callInterviewAI = async (
    messages: Message[],
    codeContext: string,
    role: Role,
    level: Level,
    mode: InterviewMode,
    targetLanguage?: string,
    sessionId: string = 'default',
    provider: string = 'openai',
    apiKey: string = '',
    onChunk?: (text: string) => void,
    selectedTopics?: string[],
    currentTopicIndex: number = 0,
    phase: PrepPhase = 'theory',
    attempt: number = 0
): Promise<AIResponse> => {
    // 1. Validation
    if (!apiKey && provider !== 'local') {
        return {
            text: `[SYSTEM ERROR] Missing API Key for provider: ${provider}. Please configure it in Settings.`,
            error: "Missing API Key"
        };
    }

    try {
        if (provider === 'openai') {
            const initialContext = mode === 'language_prep'
                ? `MODE: Language Prep. Language: ${targetLanguage}. Level: ${level}. Topics: ${selectedTopics?.join(', ')}. Current Phase: ${phase}. Attempt: ${attempt}.`
                : `MODE: Interview. Role: ${role}. Level: ${level}.`;

            const conversationHistory: any[] = messages.map(m => ({
                role: m.sender === 'ai' ? 'assistant' : m.sender === 'system' ? 'system' : 'user',
                content: m.text
            }));
            conversationHistory.unshift({ role: 'system', content: initialContext + "\n\nFollow the technical coach persona strictly." });

            const response = await axios.post(
                'https://api.openai.com/v1/chat/completions',
                { model: 'gpt-4o', messages: conversationHistory, temperature: 0.7 },
                { headers: { 'Authorization': `Bearer ${apiKey}` }, timeout: 15000 }
            );
            return { text: response.data.choices[0].message.content || 'No response generated.' };
        }

        if (provider === 'local') {
            const baseUrl = apiKey || 'http://localhost:8000';
            const cleanUrl = baseUrl.replace(/\/$/, '');

            // Add timeout for local backend
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 30000);

            try {
                const response = await fetch(`${cleanUrl}/chat`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        session_id: sessionId,
                        message: messages[messages.length - 1]?.text || "(No input)",
                        mode, level, target_role_or_language: mode === 'language_prep' ? (targetLanguage || 'general') : role,
                        context: codeContext,
                        selected_topics: selectedTopics,
                        current_topic_index: currentTopicIndex,
                        phase: phase,
                        attempt: attempt
                    }),
                    signal: controller.signal
                });
                clearTimeout(timeoutId);

                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                // Existing streaming logic...
                const reader = response.body?.getReader();
                const decoder = new TextDecoder();
                let fullText = "";

                if (reader) {
                    while (true) {
                        const { done, value } = await reader.read();
                        if (done) break;
                        const chunk = decoder.decode(value, { stream: true });
                        fullText += chunk;
                        if (onChunk) onChunk(fullText);
                    }
                }
                return { text: fullText };
            } catch (err: any) {
                console.error("Local backend error:", err);
                return {
                    text: `[CONNECTION ERROR] Could not connect to Local AI Backend at ${cleanUrl}.\n\nDetails: ${err.message}\n\nPlease ensure 'app.py' is running (uvicorn app:app --reload).`,
                    error: err.message
                };
            }
        }

        if (provider === 'gemini') {
            const initialContext = `MODE: ${mode}. Context: ${mode === 'language_prep' ? targetLanguage : role}. Level: ${level}. Topics: ${selectedTopics?.join(', ')}. Phase: ${phase}. Attempt: ${attempt}.\n\n[Code Context]:\n${codeContext}`;

            const validMessages = messages.filter(m => m.sender === 'user' || m.sender === 'ai');
            const contents = validMessages.map(m => ({
                role: m.sender === 'user' ? 'user' : 'model',
                parts: [{ text: m.text }]
            }));

            const cleanContents: any[] = [{ role: 'user', parts: [{ text: initialContext }] }];
            contents.forEach(msg => {
                const last = cleanContents[cleanContents.length - 1];
                if (last.role === msg.role) last.parts[0].text += `\n\n${msg.parts[0].text}`;
                else cleanContents.push(msg);
            });

            const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;
            const response = await axios.post(url, { contents: cleanContents, generationConfig: { temperature: 0.7 } });
            return { text: response.data.candidates[0].content.parts[0].text || 'No response.' };
        }

        return { text: `Provider ${provider} not implemented.` };
    } catch (error: any) {
        console.error('AI Error:', error);
        return { text: `Error connecting to ${provider} API. ${error.message}`, error: error.message };
    }
};

export const getSessionDetails = async (sessionId: string, baseUrl: string = 'http://localhost:8000') => {
    try {
        const cleanUrl = baseUrl.replace(/\/$/, '');
        const response = await axios.get(`${cleanUrl}/sessions/${sessionId}`);
        return response.data;
    } catch (error) {
        console.error("Failed to fetch session details", error);
        return null; // Return null if not found or error, to fail gracefully
    }
};
