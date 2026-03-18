
const express = require('express');
const cors = require('cors');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const PORT = 3000;
let PAYEVO_TOKEN = process.env.PAYEVO_TOKEN || null;
const orderToTransactionId = new Map();

function getTokenFromAuthorizationHeader(authHeader) {
    try {
        if (!authHeader || typeof authHeader !== 'string') return null;
        if (authHeader.startsWith('Bearer ')) {
            const token = authHeader.split(' ')[1] || null;
            if (!token || token.includes('.')) return null;
            return token;
        }
        if (authHeader.startsWith('Basic ')) {
            const encoded = authHeader.slice('Basic '.length).trim();
            if (!encoded) return null;
            const decoded = Buffer.from(encoded, 'base64').toString('utf8');
            const token = (decoded.split(':')[0] || '').trim();
            if (!token || token.includes('.')) return null;
            return token;
        }
        return null;
    } catch {
        return null;
    }
}

function getBasicAuthHeaderFromToken(token) {
    if (!token) return null;
    return 'Basic ' + Buffer.from(token + ':').toString('base64');
}

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

// Log all requests
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    if (req.method === 'POST') {
        // Safe log body
        try {
            console.log('Body:', JSON.stringify(req.body).substring(0, 200) + '...');
        } catch(e) {}
    }
    next();
});

// Proxy endpoint for PIX
app.post('/api/proxy/pix', async (req, res) => {
    console.log('[Proxy] Received PIX request', req.body);
    try {
        const incomingAuth = req.headers.authorization;
        const tokenFromHeader = getTokenFromAuthorizationHeader(incomingAuth);
        if (tokenFromHeader) PAYEVO_TOKEN = tokenFromHeader;
        const tokenToUse = tokenFromHeader || PAYEVO_TOKEN;
        const authHeader = getBasicAuthHeaderFromToken(tokenToUse);
        console.log('[Proxy] Auth:', authHeader ? authHeader.split(' ')[0] : 'none');
        if (!authHeader) {
            res.status(401).json({ success: false, error: 'Missing PayEvo credentials' });
            return;
        }

        const incoming = req.body || {};
        const paymentMethod = incoming.paymentMethod || incoming.payment_method || "PIX";
        const incomingCustomer = incoming.customer || incoming.payer || {};
        const customer = {
            name: incomingCustomer.name || "Cliente",
            email: incomingCustomer.email || "cliente@email.com",
            document: incomingCustomer.document || incomingCustomer.cpf || "00000000000",
            phone: incomingCustomer.phone || ""
        };

        let amount = incoming.amount;
        if (typeof amount === "string") {
            const digits = amount.replace(/[^\d]/g, "");
            amount = digits ? Number(digits) : NaN;
        }
        if (typeof amount !== "number" || !Number.isFinite(amount)) amount = 0;
        amount = Math.round(amount);

        const description = incoming.description || `Pedido ${incoming.orderId || incoming.orderNumber || Date.now()}`;
        const parsedOrderNumber = typeof description === 'string' ? ((description.match(/Pedido\s+([^\s]+)/) || [])[1] || null) : null;
        const orderNumberToStore = incoming.orderNumber || incoming.orderId || parsedOrderNumber || null;
        const upstreamBody = {
            ...incoming,
            customer,
            amount,
            description,
            paymentMethod,
            payment_method: paymentMethod
        };

        const response = await fetch('https://apiv2.payevo.com.br/functions/v1/transactions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': authHeader
            },
            body: JSON.stringify(upstreamBody)
        });

        const contentType = response.headers.get("content-type");
        if (contentType && contentType.indexOf("application/json") !== -1) {
             const data = await response.json();
             console.log('[Proxy] Upstream response:', response.status, data);
             if (!response.ok) {
                 const message = data && (data.message || data.error || data.details) ? (data.message || data.error || data.details) : "Payment failed";
                 res.status(response.status).json({ ...data, success: false, message, error: message });
                 return;
             }

             const qrCode = (data && data.pix && data.pix.qrcode) ? data.pix.qrcode : "";
             const expiresAt = (data && data.pix && data.pix.expirationDate) ? data.pix.expirationDate : null;
             const parsedOrderNumberFromResponse = data && typeof data.description === 'string' ? ((data.description.match(/Pedido\s+([^\s]+)/) || [])[1] || null) : null;
             const orderNumberResolved = orderNumberToStore || data.orderNumber || parsedOrderNumberFromResponse || null;
             if (orderNumberResolved && data && data.id) orderToTransactionId.set(String(orderNumberResolved), String(data.id));
             res.status(response.status).json({
                 ...data,
                 success: true,
                 transactionId: data.id,
                 orderNumber: orderNumberResolved,
                 qrCode,
                 qrCodeBase64: data.qrCodeBase64 || "",
                 copyPaste: qrCode,
                 expiresAt,
                 secureUrl: (data && data.pix && data.pix.receiptUrl) ? data.pix.receiptUrl : ""
             });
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

app.post('/api/proxy/get-pix-payment', async (req, res) => {
    try {
        const body = req.body || {};
        const requestedOrderNumber = body.orderNumber || body.orderId || body.pedido || null;
        const mappedTransactionId = requestedOrderNumber ? (orderToTransactionId.get(String(requestedOrderNumber)) || null) : null;
        const transactionId = body.transactionId || body.transaction_id || body.paymentId || body.payment_id || body.tx || body.id || mappedTransactionId || null;
        const incomingAuth = req.headers.authorization;
        const tokenFromHeader = getTokenFromAuthorizationHeader(incomingAuth);
        if (tokenFromHeader) PAYEVO_TOKEN = tokenFromHeader;
        const tokenToUse = tokenFromHeader || PAYEVO_TOKEN;
        const authHeader = getBasicAuthHeaderFromToken(tokenToUse);

        if (!transactionId) {
            res.json({ success: false, error: 'Pagamento não encontrado' });
            return;
        }
        if (!authHeader) {
            res.json({ success: false, error: 'Pagamento não encontrado' });
            return;
        }

        const response = await fetch(`https://apiv2.payevo.com.br/functions/v1/transactions/${encodeURIComponent(transactionId)}`, {
            method: 'GET',
            headers: {
                'Accept': 'application/json',
                ...(authHeader ? { 'Authorization': authHeader } : {})
            }
        });

        let raw;
        try {
            raw = await response.json();
        } catch {
            raw = await response.text();
        }
        if (!response.ok) {
            const message = raw && typeof raw === 'object' ? (raw.message || raw.error || raw.details) : null;
            res.json({ success: false, error: message || 'Pagamento não encontrado' });
            return;
        }

        const data = raw && typeof raw === 'object' ? raw : {};
        const pix = data.pix && typeof data.pix === 'object' ? data.pix : {};
        const qrCode = (typeof pix.qrcode === 'string' && pix.qrcode) ||
            (typeof pix.qrCode === 'string' && pix.qrCode) ||
            (typeof data.qrCode === 'string' && data.qrCode) ||
            (typeof data.copyPaste === 'string' && data.copyPaste) ||
            '';
        const expiresAt = pix.expirationDate || data.expiresAt || null;
        const rawStatus = typeof data.status === 'string' ? data.status.toLowerCase() : '';
        const status = rawStatus === 'paid' || rawStatus === 'approved' ? 'paid' : rawStatus === 'expired' ? 'expired' : 'pending';
        const orderNumber = requestedOrderNumber || data.orderNumber || (typeof data.description === 'string' ? (data.description.match(/Pedido\\s+([^\\s]+)/)?.[1] || null) : null) || null;

        res.json({
            success: true,
            data: {
                orderNumber,
                transactionId: data.id || transactionId,
                status,
                qrCode,
                copyPaste: qrCode,
                qrCodeBase64: data.qrCodeBase64 || pix.qrCodeBase64 || '',
                expiresAt
            }
        });
    } catch (error) {
        res.json({ success: false, error: error && error.message ? error.message : 'Pagamento não encontrado' });
    }
});

// Explicitly handle 404 for API routes to avoid returning HTML
// Removing * to be safe with path-to-regexp versions
app.use('/api', (req, res) => {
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
