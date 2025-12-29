const express = require('express');
const { makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const qrcode = require('qrcode-terminal'); // Optional now, but good for debug
const cors = require('cors');
const http = require('http');
const { Server } = require("socket.io");

const app = express();
const PORT = 3001;

app.use(express.json());
app.use(cors());

// Server & Socket.io Setup
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*", // Allow all origins for local dev flexibility (fixes port changes like 3002)
        methods: ["GET", "POST"]
    }
});

let sock;
let currentQR = ""; // Store last QR
let connectionStatus = "disconnected";

async function connectToWhatsApp() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');

    sock = makeWASocket({
        auth: state,
        printQRInTerminal: true,
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect, qr } = update;

        if (qr) {
            currentQR = qr;
            io.emit('qr_code', qr);
            console.log("QR Code received and emitted via socket");
        }

        if (connection === 'close') {
            const shouldReconnect = lastDisconnect.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('connection closed due to ', lastDisconnect.error, ', reconnecting ', shouldReconnect);

            connectionStatus = "disconnected";
            io.emit('status', 'disconnected');

            if (shouldReconnect) {
                connectToWhatsApp();
            }
        } else if (connection === 'open') {
            console.log('✅ Conectado ao WhatsApp!');
            io.emit('connection_status', 'open');
            if (!schedulerStarted) {
                startScheduler(sock);
                schedulerStarted = true;
            }
            connectionStatus = "connected";
            currentQR = ""; // Clear QR
            io.emit('status', 'connected');
        }
    });
}

// Socket Connection Handler
io.on('connection', (socket) => {
    console.log('Frontend connected to Socket.io');

    // Send immediate status upon connection
    socket.emit('status', connectionStatus);
    if (connectionStatus === 'disconnected' && currentQR) {
        socket.emit('qr_code', currentQR);
    }

    socket.on('disconnect', () => {
        console.log('Frontend disconnected');
    });
});

// Start WhatsApp Logic
const { startScheduler } = require('./scheduler');
let schedulerStarted = false;

connectToWhatsApp();

// Monitor connection for Scheduler start
// We hook into the socket update logic inside connectToWhatsApp via the global 'sock' or event?
// Actually 'connectToWhatsApp' defines 'sock' and listeners. 
// We can modify 'connectToWhatsApp' or just add logic inside it.
// To avoid complex find/replace inside function, let's redefine connectToWhatsApp or use the existing structure if possible.
// Wait, I can't easily hook into the internal event from here without modifying the function content.
// Better to modify the `connection === 'open'` block inside `connectToWhatsApp`.
function cleanPhone(number) {
    if (!number) return null;
    let cleaned = number.toString().replace(/\D/g, ''); // Digits only

    // Default to Brazil (55) if missing
    if (cleaned.length <= 11 && !cleaned.startsWith('55')) {
        cleaned = '55' + cleaned;
    }
    return cleaned;
}

// API Endpoints
app.post('/send-text', async (req, res) => {
    console.log("-> /send-text request received:", req.body);
    const { number, message } = req.body;

    if (!sock) {
        console.error("ERRO CRÍTICO: Instância do Socket é NULL.");
        return res.status(503).json({ error: 'WhatsApp Service not initialized' });
    }

    if (connectionStatus !== 'connected') {
        console.error("ERRO: Status de conexão incorreto:", connectionStatus);
        return res.status(503).json({ error: `WhatsApp disconnected (Status: ${connectionStatus})` });
    }

    const fullNumber = cleanPhone(number);
    console.log(`Buscando JID para o número limpo: ${fullNumber}...`);

    try {
        // 1. Verify availability on WhatsApp
        // Valid format for onWhatsApp is usually [countryCode][number] without @s.whatsapp.net
        const [result] = await sock.onWhatsApp(fullNumber);

        if (!result || !result.exists) {
            console.error(`Número não encontrado no WhatsApp: ${fullNumber}`);
            return res.status(400).json({ error: 'Número não possui conta no WhatsApp' });
        }

        const correctJid = result.jid;
        console.log(`JID oficial encontrado: ${correctJid}`);

        // 2. Send Message using the correct JID
        await sock.sendMessage(correctJid, { text: message });

        console.log("Mensagem enviada com sucesso!");
        res.status(200).json({ success: true, message: 'Message sent', target: correctJid });

    } catch (error) {
        console.error("ERRO ao enviar mensagem (Catch):", error);
        res.status(500).json({ error: 'Failed to send message', details: error.message });
    }
});

app.post('/validate-contact', async (req, res) => {
    console.log("-> /validate-contact request received:", req.body);
    const { number } = req.body;

    if (!sock) {
        return res.status(503).json({ error: 'WhatsApp Service not initialized' });
    }

    if (connectionStatus !== 'connected') {
        return res.status(503).json({ error: 'WhatsApp disconnected' });
    }

    const fullNumber = cleanPhone(number);

    if (!fullNumber) {
        return res.json({ exists: false });
    }

    try {
        const [result] = await sock.onWhatsApp(fullNumber);

        if (result && result.exists) {
            console.log(`Número Válido: ${fullNumber} -> ${result.jid}`);
            res.status(200).json({ exists: true, jid: result.jid });
        } else {
            console.log(`Número Inválido: ${fullNumber}`);
            res.status(200).json({ exists: false });
        }
    } catch (error) {
        console.error("Error validating contact:", error);
        res.status(500).json({ error: 'Validation failed', details: error.message });
    }
});

server.listen(PORT, () => {
    console.log(`WhatsApp Service (HTTP + Socket) running on port ${PORT}`);
});
