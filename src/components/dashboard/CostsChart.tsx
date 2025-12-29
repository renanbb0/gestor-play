
"use client";

import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

// Generate 30 days of mock data for Costs (approx 40-60% of revenue usually)
const generateMockData = () => {
    const data = [];
    const today = new Date();
    for (let i = 30; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        data.push({
            date: date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }),
            value: Math.floor(Math.random() * (200 - 50 + 1)) + 50, // Lower values than revenue
        });
    }
    return data;
};

const data = generateMockData();

const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
        return (
            <div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3 shadow-xl">
                <p className="text-zinc-400 text-xs mb-1">{label}</p>
                <p className="text-white font-bold text-lg">
                    {new Intl.NumberFormat("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                    }).format(payload[0].value)}
                </p>
            </div>
        );
    }
    return null;
};

export function CostsChart({ className }: { className?: string }) {
    return (
        <Card className={`border-white/10 bg-white/5 backdrop-blur-md shadow-xl shadow-black/20 ${className}`}>
            <CardHeader>
                <CardTitle className="text-zinc-100">Custos Operacionais</CardTitle>
            </CardHeader>
            <CardContent className="pl-0">
                <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="colorCosts" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.5} />
                                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <XAxis
                                dataKey="date"
                                stroke="#52525b" // zinc-600
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={(value) => value.split("/")[0]}
                            />
                            <YAxis hide />
                            <Tooltip
                                content={<CustomTooltip />}
                                cursor={{ stroke: "#ef4444", strokeWidth: 1, strokeOpacity: 0.2 }}
                            />
                            <Area
                                type="monotone"
                                dataKey="value"
                                stroke="#ef4444" // Red-500
                                strokeWidth={3}
                                fillOpacity={1}
                                fill="url(#colorCosts)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </CardContent>
        </Card>
    );
}
