
import React from "react";
import { cn } from "@/lib/utils";
import { TEMPLATE_VARIABLES } from "@/lib/templates";

interface MacOSMessagePreviewProps {
    content: string;
    variables?: Record<string, string>; // Optional mock values for variables
}

export function MacOSMessagePreview({ content }: MacOSMessagePreviewProps) {
    // Basic replacements for preview (replace {variable} with [Example])
    const previewContent = TEMPLATE_VARIABLES.reduce((acc, v) => {
        return acc.replace(new RegExp(v.key, 'g'), v.example);
    }, content);

    // If empty, show placeholder
    const displayContent = previewContent || "Sua mensagem aparecerá aqui...";

    // Get current time for the mock message
    const now = new Date();
    const timeString = now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

    return (
        <div className="w-full max-w-md mx-auto font-sans select-none">
            {/* MacOS Window Frame */}
            <div className="rounded-xl overflow-hidden bg-[#1e1e1e] shadow-[0_20px_50px_rgba(0,0,0,0.5)] border border-white/10 ring-1 ring-white/5 relative backdrop-blur-xl">

                {/* Window Header (Title Bar) */}
                <div className="h-10 bg-[#2d2d2d]/80 border-b border-black/20 flex items-center px-4 justify-between backdrop-blur-md">
                    <div className="flex gap-2 group">
                        <div className="w-3 h-3 rounded-full bg-[#FF5F56] border border-[#E0443E] shadow-sm transform group-hover:scale-105 transition-transform" />
                        <div className="w-3 h-3 rounded-full bg-[#FFBD2E] border border-[#DTA935] shadow-sm transform group-hover:scale-105 transition-transform delay-75" />
                        <div className="w-3 h-3 rounded-full bg-[#27C93F] border border-[#1AAB29] shadow-sm transform group-hover:scale-105 transition-transform delay-150" />
                    </div>
                    <div className="text-[10px] font-medium text-zinc-500 uppercase tracking-widest">
                        WhatsApp Web
                    </div>
                    <div className="w-14" /> {/* Spacer for balance */}
                </div>

                {/* Sidebar + Chat Area Layout */}
                <div className="flex h-[350px]">
                    {/* Mock Sidebar */}
                    <div className="w-[80px] bg-[#1a1a1... continue sidebar color] bg-zinc-900 border-r border-white/5 hidden sm:flex flex-col items-center py-4 gap-4">
                        <div className="w-10 h-10 rounded-full bg-zinc-800 animate-pulse opacity-50" />
                        <div className="w-8 h-8 rounded-full bg-zinc-800/50" />
                        <div className="w-8 h-8 rounded-full bg-zinc-800/50" />
                        <div className="w-8 h-8 rounded-full bg-zinc-800/50" />
                    </div>

                    {/* Chat Area */}
                    <div className="flex-1 bg-[#0b141a] relative flex flex-col">

                        {/* Chat Background Pattern (CSS Pattern) */}
                        <div className="absolute inset-0 opacity-[0.03]"
                            style={{
                                backgroundImage: `url("data:image/svg+xml,%3Csvg width='64' height='64' viewBox='0 0 64 64' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M8 16c4.418 0 8-3.582 8-8s-3.582-8-8-8-8 3.582-8 8 3.582 8 8 8zm0-2c3.314 0 6-2.686 6-6s-2.686-6-6-6-6 2.686-6 6 2.686 6 6 6zm33.414-6l5.95-5.95L45.95.636 38.003 8.583 30.056.636 28.64 2.05 34.59 8l-5.95 5.95 1.414 1.414L38.003 9.417l8.05 7.95 1.414-1.414-5.95-5.95L47.414 4l-5.95-5.95L40.05.636 38.003 2.683 35.956.636 34.542 2.05 40.492 8l-5.95 5.95 1.414 1.414L41.95 9.417l5.95 5.95 1.514-1.514L43.464 8l5.95-5.95zM40 48c4.418 0 8-3.582 8-8s-3.582-8-8-8-8 3.582-8 8 3.582 8 8 8zm0-2c3.314 0 6-2.686 6-6s-2.686-6-6-6-6 2.686-6 6 2.686 6 6 6zM9.414 40l5.95-5.95-1.414-1.414L8 38.586l-5.95-5.95L.636 34.05 6.586 40l-5.95 5.95 1.414 1.414L8 41.414l5.95 5.95 1.414-1.414L9.414 40z' fill='%23ffffff' fill-opacity='1' fill-rule='evenodd'/%3E%3C/svg%3E")`
                            }}
                        />

                        {/* Chat Header */}
                        <div className="h-14 bg-[#202c33] flex items-center px-4 gap-3 border-b border-[#2e3b43] z-10">
                            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-purple-500 to-indigo-500 flex items-center justify-center text-white text-xs font-bold shadow-lg">
                                GP
                            </div>
                            <div className="flex-1">
                                <div className="text-white text-sm font-medium leading-tight">Joãozinho</div>
                                <div className="text-xs text-zinc-400">online</div>
                            </div>
                        </div>

                        {/* Messages Area */}
                        <div className="flex-1 p-6 overflow-y-auto flex flex-col gap-2 relative">
                            {/* Received Message Stub */}
                            <div className="self-start max-w-[80%] bg-[#202c33] rounded-lg rounded-tl-none p-2 mb-2 shadow-sm">
                                <div className="text-sm text-zinc-300">Olá, gostaria de renovar minha assinatura!</div>
                                <div className="text-[10px] text-zinc-500 text-right mt-1">10:45</div>
                            </div>

                            {/* Sent Message (Preview) */}
                            <div className={cn(
                                "self-end max-w-[80%] bg-[#005c4b] rounded-lg rounded-tr-none px-2 py-1 shadow-md transition-all duration-300 ease-out",
                                !content && "opacity-50 grayscale"
                            )}>
                                <div className="text-sm text-[#e9edef] whitespace-pre-wrap leading-relaxed min-w-[100px] min-h-[20px]">
                                    {displayContent}
                                </div>
                                <div className="flex justify-end items-center gap-1 mt-1 -mb-1">
                                    <span className="text-[10px] text-[#8696a0]">{timeString}</span>
                                    <div className="flex">
                                        <svg viewBox="0 0 16 11" height="11" width="16" preserveAspectRatio="xMidYMid meet" className="block text-[#53bdeb]"><path fill="currentColor" d="M10.041 8.29L7.306 11.025l-.713-.712 2.733-2.735L6.03 4.283 6.744 3.57l3.298 3.296 2.94-3.675.787.63-3.727 4.469zM16 1.836L15.286 1.206 11.077 6.468 10.37 5.755 14.58 1.49l-2.94.981-3.297-3.296-.713.712 4.01 4.01-2.732 2.734-.713.712 3.445-3.446L16 1.836z"></path></svg>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Input Area Stub */}
                        <div className="h-12 bg-[#202c33] flex items-center px-4 gap-3 z-10 border-t border-[#2e3b43]">
                            <div className="text-zinc-500">
                                <svg viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6"><circle cx="12" cy="12" r="10"></circle><path d="M8 14s1.5 2 4 2 4-2 4-2"></path><line x1="9" y1="9" x2="9.01" y2="9"></line><line x1="15" y1="9" x2="15.01" y2="9"></line></svg>
                            </div>
                            <div className="flex-1 h-8 bg-[#2a3942] rounded-lg"></div>
                            <div className="text-zinc-500">
                                <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" className="w-6 h-6"><path d="M2.01 21L23 12 2.01 3 2 10l15 2-15 2z"></path></svg>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div className="text-center mt-3 text-zinc-500 text-xs font-medium">
                Pré-visualização (Estilo MacOS/WhatsApp Web)
            </div>
        </div>
    );
}
