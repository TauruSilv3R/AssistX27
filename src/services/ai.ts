
import axios from 'axios';

interface AIResponse {
    text: string;
    error?: string;
}

const DEFAULT_SYSTEM_PROMPT = "You are a helpful AI assistant.";

export const callAI = async (
    message: string,
    apiKey: string,
    provider: 'openai' | 'anthropic' | 'gemini' = 'openai'
): Promise<AIResponse> => {
    if (!message) return { text: '', error: 'Message is empty' };

    if (!apiKey) {
        // If no API key is provided, return a simulated response
        await new Promise(resolve => setTimeout(resolve, 1000));
        return {
            text: `[SIMULATED RESPONSE] I received your message: "${message}". To get real AI responses, please click the Settings icon and enter your API key.`
        };
    }

    try {
        let responseText = '';

        if (provider === 'openai') {
            const response = await axios.post(
                'https://api.openai.com/v1/chat/completions',
                {
                    model: 'gpt-3.5-turbo',
                    messages: [
                        { role: 'system', content: DEFAULT_SYSTEM_PROMPT },
                        { role: 'user', content: message }
                    ],
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${apiKey}`,
                    },
                }
            );
            responseText = response.data.choices[0].message.content;
        }
        else if (provider === 'anthropic') {
            // Basic Anthropic implementation (would need more nuanced handling for full feature set)
            const response = await axios.post(
                'https://api.anthropic.com/v1/messages',
                {
                    model: 'claude-3-opus-20240229',
                    max_tokens: 1024,
                    messages: [
                        { role: 'user', content: message }
                    ],
                },
                {
                    headers: {
                        'x-api-key': apiKey,
                        'anthropic-version': '2023-06-01',
                        'content-type': 'application/json',
                    },
                }
            );
            responseText = response.data.content[0].text;
        }
        else if (provider === 'gemini') {
            // Basic Gemini implementation
            const response = await axios.post(
                `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
                {
                    contents: [{ parts: [{ text: message }] }]
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                    }
                }
            );
            responseText = response.data.candidates[0].content.parts[0].text;
        }

        return { text: responseText };
    } catch (error: any) {
        console.error('AI API Error:', error);
        return {
            text: '',
            error: error.response?.data?.error?.message || error.message || 'Failed to get response from AI provider.'
        };
    }
};
