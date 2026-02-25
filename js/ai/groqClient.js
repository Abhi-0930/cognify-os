// ============================================
// CognifyOS – Groq API Client
// ============================================

let GROQ_KEY = '';
const API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'llama-3.3-70b-versatile';

function setGroqKey(key) {
    GROQ_KEY = key;
}

async function callGroq(prompt, systemInstruction = '') {
    if (!GROQ_KEY) throw new Error('Groq API key not configured');

    const messages = [];
    if (systemInstruction) {
        messages.push({ role: 'system', content: systemInstruction });
    }
    messages.push({ role: 'user', content: prompt });

    const body = {
        model: MODEL,
        messages: messages,
        temperature: 0.7,
        max_tokens: 2048,
        response_format: { type: 'json_object' }
    };

    const res = await fetch(API_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${GROQ_KEY}`
        },
        body: JSON.stringify(body),
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || `Groq API error: ${res.status}`);
    }

    const data = await res.json();
    const text = data.choices?.[0]?.message?.content;

    if (!text) throw new Error('Empty response from Groq');

    try {
        return JSON.parse(text);
    } catch {
        const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (jsonMatch) return JSON.parse(jsonMatch[1].trim());
        return { rawText: text };
    }
}

async function analyzeDecision(decision) {
    const prompt = `Analyze this decision and provide structured insights in JSON.
Decision: "${decision.title}"
Description: "${decision.description}"
Criteria: ${JSON.stringify(decision.criteria.map(c => ({ name: c.name, weight: c.weight })))}
Options: ${JSON.stringify(decision.options.map(o => o.name))}

Return JSON:
{
  "missingCriteria": ["..."],
  "detectedBiasLanguage": ["..."],
  "tradeoffInsights": ["..."],
  "riskWarnings": ["..."]
}`;
    return callGroq(prompt, 'You are a decision science expert.');
}

async function detectBias(reflection) {
    const prompt = `Analyze this reflection for cognitive biases. Return JSON:
{"detectedBias": "...", "confidence": 0.9, "explanation": "...", "mitigationSuggestion": "..."}
Reflection: "${reflection}"`;
    return callGroq(prompt, 'You are a cognitive psychology expert.');
}

async function analyzeFocusReflection(session) {
    const prompt = `Analyze this deep work session and return JSON:
{"emotionalTone": "...", "distractionThemes": [], "improvements": [], "productivityScore": 90}
Details: ${JSON.stringify(session)}`;
    return callGroq(prompt, 'You are a productivity coach.');
}

async function generateStrategicPlan(data) {
    const prompt = `Generate a 30/60/90 day strategic plan in JSON structure:
{"thirtyDay": [], "sixtyDay": [], "ninetyDay": [], "riskAlerts": [], "missingMilestones": []}
Data: ${JSON.stringify(data)}`;
    return callGroq(prompt, 'You are a strategic planning AI.');
}

async function generatePatternInsights(aggregatedData) {
    const prompt = `Analyze trends and return JSON:
{"patternCorrelations": [], "strategicAdjustments": [], "strengths": [], "areasForGrowth": []}
Data: ${JSON.stringify(aggregatedData)}`;
    return callGroq(prompt, 'You are an analytical psychologist.');
}

window.CognifyOS_AI = {
    analyzeDecision,
    detectBias,
    analyzeFocusReflection,
    generateStrategicPlan,
    generatePatternInsights,
    setApiKey: setGroqKey
};
