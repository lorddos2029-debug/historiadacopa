
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Log all requests
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    if (req.method === 'POST') {
        console.log('Body:', JSON.stringify(req.body).substring(0, 200) + '...');
    }
    next();
});

// Proxy endpoint for PIX
app.post('/api/proxy/pix', async (req, res) => {
    console.log('[Proxy] Received PIX request', req.body);
    try {
        const response = await fetch('https://api.payevo.com.br/v1/pix', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': req.headers.authorization
            },
            body: JSON.stringify(req.body)
        });

        const contentType = response.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
             const data = await response.json();
             console.log('[Proxy] Upstream response:', response.status, data);
             res.status(response.status).json(data);
        } else {
             const text = await response.text();
             console.log('[Proxy] Upstream response (non-JSON):', response.status, text);
             res.status(response.status).send(text);
        }

    } catch (error) {
        console.error('[Proxy] Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Proxy endpoint for Transactions (Card)
app.post('/api/proxy/transactions', async (req, res) => {
    console.log('[Proxy] Received Card request', req.body);
    try {
        const response = await fetch('https://api.payevo.com.br/v1/transactions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': req.headers.authorization
            },
            body: JSON.stringify(req.body)
        });

        const contentType = response.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
             const data = await response.json();
             console.log('[Proxy] Upstream response:', response.status, data);
             res.status(response.status).json(data);
        } else {
             const text = await response.text();
             console.log('[Proxy] Upstream response (non-JSON):', response.status, text);
             res.status(response.status).send(text);
        }
    } catch (error) {
        console.error('[Proxy] Error:', error);
        res.status(500).json({ error: error.message });
    }
});

// Explicitly handle 404 for API routes to avoid returning HTML
app.use('/api/*', (req, res) => {
    res.status(404).json({ error: 'API route not found' });
});

// Fallback for SPA
app.use((req, res) => {
    console.log(`[Fallback] Serving index.html for ${req.url}`);
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
