const fetch = require('node-fetch'); // Using dynamic import in modern node, but simple require for this context if mock or native fetch available.
// Node 18+ has native fetch.

async function sendTestMessage() {
    const url = 'http://localhost:3001/send-text';
    const data = {
        number: '5585999999999', // Substitua pelo seu numero real para testar
        message: '🤖 Olá! Esta é uma mensagem de teste do GestorPlay.'
    };

    console.log("Enviando requisição...", data);

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        const result = await response.json();
        console.log("Resposta do Servidor:", result);
    } catch (error) {
        console.error("Erro na requisição:", error);
    }
}

sendTestMessage();
