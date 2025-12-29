import { ArrowUp, ArrowDown, DollarSign, Users, Monitor, AlertTriangle } from "lucide-react"

interface DashboardMetricsProps {
    financials?: { revenue: number; cost: number; profit: number }
    metrics?: {
        activeCustomers: number
        totalScreens: number
        freeScreens: number
        accountsExpiringSoon: number
    }
    loading?: boolean
}

export function DashboardMetrics({ financials, metrics, loading }: DashboardMetricsProps) {
    // Fallback/Mock Data if no props provided or loading
    const revenue = financials?.revenue || 0
    const activeCustomers = metrics?.activeCustomers || 0
    const totalScreens = metrics?.totalScreens || 1
    const freeScreens = metrics?.freeScreens || 0
    const occupiedScreens = totalScreens - freeScreens
    const expiring = metrics?.accountsExpiringSoon || 0

    const cards = [
        {
            title: "Faturamento",
            value: revenue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
            icon: DollarSign,
            color: "text-emerald-500",
            bgColor: "bg-emerald-500/10",
            change: "+12.5%",
            changeColor: "text-emerald-500",
            arrow: ArrowUp
        },
        {
            title: "Custos",
            value: (financials?.cost || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
            icon: ArrowDown,
            color: "text-red-500",
            bgColor: "bg-red-500/10",
            change: "-2.5%",
            changeColor: "text-red-500",
            arrow: ArrowDown
        },
        {
            title: "Lucro Líquido",
            value: (financials?.profit || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }),
            icon: DollarSign,
            color: "text-purple-500",
            bgColor: "bg-purple-500/10",
            change: "+8.4%",
            changeColor: "text-purple-500",
            arrow: ArrowUp
        },
        {
            title: "Clientes Ativos",
            value: activeCustomers.toString(),
            icon: Users,
            color: "text-blue-500",
            bgColor: "bg-blue-500/10",
            change: "+3.2%",
            changeColor: "text-blue-500",
            arrow: ArrowUp
        },
        {
            title: "Ocupação de Telas",
            value: `${occupiedScreens}/${totalScreens}`,
            subValue: "Telas",
            icon: Monitor,
            color: "text-indigo-500",
            bgColor: "bg-indigo-500/10",
            change: "-2.1%",
            changeColor: "text-indigo-500",
            arrow: ArrowDown
        },
        {
            title: "Renovações",
            value: expiring.toString(),
            icon: AlertTriangle,
            color: "text-orange-500",
            bgColor: "bg-orange-500/10",
            change: "Próx. 3 dias",
            changeColor: "text-orange-500",
            arrow: null // Special case
        }
    ]

    return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {cards.map((card, index) => (
                <div key={index} className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-md p-6 shadow-xl shadow-black/20 hover:border-purple-500/20 transition-all duration-300 group">
                    <div className="flex items-start justify-between">
                        <div className={`flex h-12 w-12 items-center justify-center rounded-full ${card.bgColor} ${card.color} ring-1 ring-white/5`}>
                            <card.icon className="h-6 w-6" />
                        </div>
                        <div className={`flex items-center gap-1 text-sm font-medium ${card.changeColor}`}>
                            {card.change}
                            {card.arrow && <card.arrow className="h-4 w-4" />}
                        </div>
                    </div>

                    <div className="mt-4 flex items-end justify-between">
                        <div>
                            <h4 className="text-3xl font-bold text-white tracking-tight">
                                {loading ? "..." : card.value}
                            </h4>
                            <span className="text-sm text-zinc-400 font-medium">{card.title}</span>
                        </div>
                    </div>
                </div>
            ))}
        </div>
    )
}
