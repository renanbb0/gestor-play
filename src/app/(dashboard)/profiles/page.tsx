"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Monitor, Filter, Loader2 } from "lucide-react"
import { toast } from "sonner"

export default function ProfilesPage() {
    const [profiles, setProfiles] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [filter, setFilter] = useState("all")

    useEffect(() => {
        fetchProfiles()
    }, [])

    async function fetchProfiles() {
        setLoading(true)
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select(`
                    *,
                    accounts (
                        email_login,
                        services (name)
                    )
                `)
                .order('created_at', { ascending: false })

            if (error) throw error

            setProfiles(data || [])
        } catch (error: any) {
            console.error("Supabase Error:", error)
            toast.error("Erro ao buscar perfis", { description: error.message })
        }
        setLoading(false)
    }

    const filteredProfiles = profiles.filter(p => filter === "all" || p.status === filter)

    return (
        <div className="space-y-6">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Gestão de Perfis</h1>
                    <p className="text-zinc-400">Visão geral de todas as telas do sistema.</p>
                </div>
                <div className="flex items-center gap-2">
                    <Select value={filter} onValueChange={setFilter}>
                        <SelectTrigger className="w-[180px] bg-zinc-900/50 border-white/10 text-white">
                            <Filter className="w-4 h-4 mr-2" />
                            <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent className="bg-zinc-950 border-white/10 text-white">
                            <SelectItem value="all">Todos</SelectItem>
                            <SelectItem value="available">Disponíveis</SelectItem>
                            <SelectItem value="occupied">Ocupados</SelectItem>
                            <SelectItem value="suspended">Suspensos</SelectItem>
                        </SelectContent>
                    </Select>
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-500" />
                        <Input placeholder="Buscar perfil..." className="pl-8 w-[200px] bg-zinc-900/50 border-white/10 text-white placeholder:text-zinc-500" />
                    </div>
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center p-8"><Loader2 className="animate-spin text-purple-500" /></div>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {filteredProfiles.length === 0 && <p className="col-span-3 text-center text-zinc-500">Nenhum perfil encontrado.</p>}
                    {filteredProfiles.map((profile) => (
                        <Card key={profile.id} className="overflow-hidden border-l-4 bg-zinc-900/50 border-white/5 backdrop-blur-md shadow-lg" style={{ borderLeftColor: profile.status === 'available' ? '#10b981' : profile.status === 'occupied' ? '#ef4444' : '#eab308' }}>
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 bg-zinc-950/30">
                                <CardTitle className="text-sm font-medium text-zinc-400">
                                    {profile.accounts?.services?.name || "Serviço Desconhecido"}
                                </CardTitle>
                                {profile.status === 'available' && <Badge className="bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20">Livre</Badge>}
                                {profile.status === 'occupied' && <Badge className="bg-red-500/10 text-red-500 border-red-500/20 hover:bg-red-500/20">Ocupado</Badge>}
                                {profile.status === 'suspended' && <Badge className="bg-yellow-500/10 text-yellow-500 border-yellow-500/20 hover:bg-yellow-500/20">Suspenso</Badge>}
                            </CardHeader>
                            <CardContent className="pt-4">
                                <div className="flex items-center gap-3 mb-4">
                                    <div className="bg-purple-500/10 p-2 rounded-full">
                                        <Monitor className="w-6 h-6 text-purple-500" />
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-white">{profile.name}</h3>
                                        <p className="text-xs text-zinc-500">{profile.accounts?.email_login}</p>
                                    </div>
                                </div>

                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between border-b border-white/5 pb-1">
                                        <span className="text-zinc-500">PIN</span>
                                        <span className="font-mono text-zinc-300">{profile.pin_code || "N/A"}</span>
                                    </div>
                                    <div className="flex justify-between pt-1">
                                        <span className="text-zinc-500">Cliente</span>
                                        <span className="font-medium text-zinc-300">-</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}

