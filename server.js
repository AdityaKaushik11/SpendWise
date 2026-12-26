import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import insightsHandler from './api/insights.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 5005

app.use(cors())
app.use(express.json())

app.get('/api/test', (req, res) => {
    res.json({ message: 'Backend is working' })
})

app.post('/api/insights', insightsHandler)

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`)
})