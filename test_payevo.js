
const fetch = require('node-fetch');

async function test() {
    const payload = {
      customer: {
        name: 'Cliente',
        email: 'cliente@email.com',
        document: '00000000000',
        phone: ''
      },
      amount: 20757,
      description: 'Pedido 1773843660742',
      paymentMethod: 'PIX',
      payment_method: 'PIX'
    };

    const token = process.env.PAYEVO_TOKEN;
    if (!token) throw new Error('Missing PAYEVO_TOKEN env var');
    const authHeader = 'Basic ' + Buffer.from(token + ':').toString('base64');

    const res = await fetch('https://apiv2.payevo.com.br/functions/v1/transactions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': authHeader
        },
        body: JSON.stringify(payload)
    });
    
    console.log(res.status);
    const text = await res.text();
    console.log(text);
}

test();
