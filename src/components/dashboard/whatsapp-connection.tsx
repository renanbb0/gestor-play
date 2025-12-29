"use client"

import React, { useEffect, useState } from 'react';
import { io } from "socket.io-client";
import { QRCodeSVG } from 'qrcode.react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Smartphone, CheckCircle } from "lucide-react";

const SOCKET_URL = "http://localhost:3001";

export function WhatsAppConnection() {
    const [socket, setSocket] = useState<any>(null);
    const [qrCode, setQrCode] = useState<string>("");
    const [status, setStatus] = useState<"disconnected" | "connected">("disconnected");
    const [connected, setConnected] = useState(false);

    useEffect(() => {
        const newSocket = io(SOCKET_URL);
        setSocket(newSocket);

        newSocket.on("connect", () => {
            console.log("Connected to WhatsApp Service Socket");
            setConnected(true);
        });

        newSocket.on("disconnect", () => {
            console.log("Disconnected from WhatsApp Service Socket");
            setConnected(false);
        });

        newSocket.on("qr_code", (qr: string) => {
            console.log("Received QR");
            setQrCode(qr);
            setStatus("disconnected");
        });

        newSocket.on("status", (s: "disconnected" | "connected") => {
            console.log("Status update:", s);
            setStatus(s);
            if (s === 'connected') {
                setQrCode(""); // Clear QR when connected
            }
        });

        return () => {
            newSocket.disconnect();
        };
    }, []);

    return (
        <Card className="w-full max-w-sm mx-auto shadow-md">
            <CardHeader className="text-center">
                <CardTitle className="flex items-center justify-center gap-2">
                    <Smartphone className="w-6 h-6 text-primary" />
                    Conexão WhatsApp
                </CardTitle>
                <CardDescription>
                    Escaneie o QR Code para ativar o envio automático de mensagens.
                </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center justify-center min-h-[300px] space-y-4">
                {!connected ? (
                    <div className="flex flex-col items-center text-muted-foreground">
                        <Loader2 className="w-8 h-8 animate-spin mb-2" />
                        <p>Conectando ao serviço local...</p>
                        <p className="text-xs text-red-500 mt-2">Verifique se o backend (porta 3001) está rodando.</p>
                    </div>
                ) : status === 'connected' ? (
                    <div className="flex flex-col items-center animate-in fade-in zoom-in duration-500">
                        <div className="bg-green-500/10 p-6 rounded-full mb-4">
                            <CheckCircle className="w-16 h-16 text-green-500" />
                        </div>
                        <h3 className="text-xl font-bold text-green-500">Sincronizado</h3>
                        <p className="text-sm text-center text-muted-foreground mt-2">
                            O GestorPlay está pronto para enviar mensagens.
                        </p>
                    </div>
                ) : qrCode ? (
                    <div className="flex flex-col items-center animate-in fade-in zoom-in duration-300">
                        <div className="bg-white p-4 rounded-xl shadow-inner mb-4">
                            <QRCodeSVG value={qrCode} size={200} />
                        </div>
                        <p className="text-sm text-muted-foreground animate-pulse">
                            Aguardando leitura...
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col items-center text-muted-foreground">
                        <Loader2 className="w-8 h-8 animate-spin mb-2" />
                        <p>Gerando QR Code...</p>
                    </div>
                )}

                <div className="flex items-center gap-2 mt-4">
                    <span className="text-xs text-muted-foreground">Status do Serviço:</span>
                    <Badge variant={connected ? "default" : "destructive"} className="text-[10px] h-5">
                        {connected ? "Online" : "Offline"}
                    </Badge>
                </div>
            </CardContent>
        </Card>
    )
}
