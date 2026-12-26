import { GoogleGenAI } from '@google/genai'
import { createClient } from '@supabase/supabase-js'

// Runs as a Vercel function in production and is mounted by server.js locally.
export default async function handler(req, res) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' })
    }

    try {
        const { GEMINI_API_KEY, VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY } = process.env

        if (!GEMINI_API_KEY || !VITE_SUPABASE_URL || !VITE_SUPABASE_ANON_KEY) {
            return res.status(500).json({ error: 'AI insights are not configured on the server' })
        }

        // Only signed-in users may spend the Gemini quota.
        const token = (req.headers.authorization || '').replace(/^Bearer /, '')
        if (!token) {
            return res.status(401).json({ error: 'Please log in again' })
        }
        const supabase = createClient(VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, {
            auth: { persistSession: false, autoRefreshToken: false },
        })
        const { data, error: authError } = await supabase.auth.getUser(token)
        if (authError || !data.user) {
            return res.status(401).json({ error: 'Please log in again' })
        }

        const { expenses } = req.body || {}
        if (!Array.isArray(expenses)) {
            return res.status(400).json({ error: 'Expenses array is required' })
        }

        const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY })

        const prompt = `
You are a finance assistant.
Analyze the following expense data and return a JSON structure with spending insights.

Expense data:
${JSON.stringify(expenses, null, 2)}

Return only valid JSON in this EXACT format:
{
  "insights": {
    "topCategory": {
      "category": "String",
      "amount": 0,
      "percentage": 0
    },
    "pattern": {
      "title": "String",
      "summary": "String"
    },
    "recommendation": {
      "title": "String",
      "summary": "String"
    }
  }
}
`

        const result = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        })
        const cleaned = result.text.replace(/```json|```/g, '').trim()

        return res.status(200).json(JSON.parse(cleaned))
    } catch (error) {
        console.error('Insights API error:', error)
        return res.status(500).json({ error: 'Failed to generate insights' })
    }
}
