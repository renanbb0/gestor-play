"use client"

import { useEffect, useState } from "react"
import { supabase } from "@/lib/supabase"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Users, Activity, AlertTriangle, MonitorPlay, Loader2, DollarSign, TrendingDown, TrendingUp } from "lucide-react"
import { RevenueChart } from "@/components/dashboard/RevenueChart"
import { CostsChart } from "@/components/dashboard/CostsChart"
import { DashboardMetrics } from "@/components/dashboard/DashboardMetrics"

export default function DashboardPage() {
    const [financials, setFinancials] = useState({ revenue: 0, cost: 0, profit: 0 })
    const [metrics, setMetrics] = useState({
        activeCustomers: 0,
        totalScreens: 0,
        freeScreens: 0,
        totalScreensPct: "0",
        accountsExpiringSoon: 0,
        expiringAccountsList: [] as any[]
    })
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        fetchMetrics()
    }, [])

    async function fetchMetrics() {
        setLoading(true)
        try {
            // 1. Revenue (Sum of active subscriptions price)
            const { data: subs } = await supabase.from('subscriptions').select('price').eq('active', true)
            const revenue = subs?.reduce((acc, curr) => acc + (curr.price || 0), 0) || 0

            // 2. Cost (Sum of active accounts cost)
            const { data: accs } = await supabase.from('accounts').select('cost')
            const cost = accs?.reduce((acc, curr) => acc + (curr.cost || 0), 0) || 0

            setFinancials({ revenue, cost, profit: revenue - cost })

            // 3. Active Customers
            const { count: customerCount } = await supabase.from('customers').select('*', { count: 'exact', head: true })

            // 4. Free/Total Screens
            const { count: free } = await supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('status', 'available')
            const { count: total } = await supabase.from('profiles').select('*', { count: 'exact', head: true })

            // 5. Expiring Accounts (Renovation Date <= 3 days)
            const today = new Date()
            const threeDays = new Date()
            threeDays.setDate(today.getDate() + 3)

            const { data: expiring } = await supabase
                .from('accounts')
                .select('id, email_login, renewal_date, services(name), cost')
                .lte('renewal_date', threeDays.toISOString())
                .order('renewal_date', { ascending: true })

            setMetrics({
                activeCustomers: customerCount || 0,
                totalScreens: total || 0,
                freeScreens: free || 0,
                totalScreensPct: (total || 0) > 0 ? (((free || 0) / (total || 1)) * 100).toFixed(0) : "0",
                accountsExpiringSoon: expiring?.length || 0,
                expiringAccountsList: expiring || []
            })

        } catch (error) {
            console.error("Error fetching metrics:", error)
        }
        setLoading(false)
    }

    if (loading) {
        return <div className="flex justify-center p-8 h-full items-center"><Loader2 className="animate-spin text-purple-500 h-8 w-8" /></div>
    }

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Dashboard</h1>
                    <p className="text-zinc-400 text-sm">Visão geral da sua operação de streaming.</p>
                </div>
                <div className="flex items-center gap-2 text-sm text-zinc-500 bg-zinc-900/50 px-3 py-1 rounded-full border border-white/5 backdrop-blur-sm">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span>Sistema Operacional</span>
                </div>
            </div>

            {/* Metrics Section */}
            <DashboardMetrics financials={financials} metrics={metrics} loading={loading} />

            {/* Alerts Section */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <div className="col-span-4 space-y-4">
                    <RevenueChart />
                    <CostsChart />
                </div>
                <Card className="col-span-3 bg-zinc-900/50 border-white/5 backdrop-blur-md shadow-lg relative overflow-hidden h-fit">

                    {/* Glow effect for alert card */}
                    <div className="absolute top-0 right-0 w-24 h-24 bg-red-500/10 blur-3xl rounded-full -mr-10 -mt-10 pointer-events-none"></div>

                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-white">
                            <AlertTriangle className="h-5 w-5 text-red-500" />
                            Atenção Necessária
                        </CardTitle>
                        <CardDescription className="text-zinc-500">
                            Renovações críticas de contas principais.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {metrics.expiringAccountsList.length === 0 && (
                                <p className="text-sm text-zinc-500 text-center py-4">Nenhuma renovação crítica em breve.</p>
                            )}
                            {metrics.expiringAccountsList.map((item, i) => (
                                <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-zinc-950/40 border border-white/5 hover:border-white/10 transition-colors">
                                    <div className="space-y-1">
                                        <p className="text-sm font-medium leading-none text-zinc-200 max-w-[150px] truncate" title={item.email_login}>
                                            {item.services?.name} <span className="text-zinc-500 text-xs">({item.email_login})</span>
                                        </p>
                                        <p className="text-xs text-red-400">Vence: {new Date(item.renewal_date).toLocaleDateString()}</p>
                                    </div>
                                    <div className="font-medium text-xs bg-red-500/10 text-red-400 border border-red-500/20 px-2 py-1 rounded">
                                        {item.cost ? `R$ ${item.cost}` : 'R$ -'}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div >
    )
}
