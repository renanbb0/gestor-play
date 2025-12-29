"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Plus, Server, Edit, Trash2, Loader2 } from "lucide-react"
import { toast } from "sonner"

export default function ServicesPage() {
    const [services, setServices] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [newService, setNewService] = useState({ name: "", price: "", screens: "4" })
    const [editMode, setEditMode] = useState(false)
    const [currentServiceId, setCurrentServiceId] = useState<string | null>(null)

    // Fetch Services from Supabase with fallback
    useEffect(() => {
        fetchServices()
    }, [])

    async function fetchServices() {
        setLoading(true)
        try {
            const { data, error } = await supabase
                .from('services')
                .select('*')
                .order('created_at', { ascending: false })

            if (error) throw error

            setServices(data || [])
        } catch (err: any) {
            console.error('Supabase error:', err)
            toast.error("Erro ao carregar serviços", { description: err.message })
        }
        setLoading(false)
    }

    const handleSave = async () => {
        if (!newService.name) return

        const price = parseFloat(newService.price) || 0
        const max_screens = parseInt(newService.screens) || 1

        setLoading(true)
        try {
            if (editMode && currentServiceId) {
                // Update Logic
                const { error } = await supabase
                    .from('services')
                    .update({ name: newService.name, base_price: price, max_screens })
                    .eq('id', currentServiceId)

                if (error) throw error

                // Update local state
                setServices(services.map(s => s.id === currentServiceId ? { ...s, name: newService.name, base_price: price, max_screens } : s))
                toast.success("Serviço atualizado!")
            } else {
                // Create Logic
                const { data, error } = await supabase
                    .from('services')
                    .insert([
                        { name: newService.name, base_price: price, max_screens }
                    ])
                    .select()

                if (error) throw error

                if (data) setServices([data[0], ...services])
                toast.success("Serviço criado!")
            }

            closeModal()
        } catch (err: any) {
            console.error('Error saving service:', err)
            toast.error("Erro ao salvar", { description: err.message })
        }
        setLoading(false)
    }

    const openCreateModal = () => {
        setEditMode(false)
        setNewService({ name: "", price: "", screens: "4" })
        setIsDialogOpen(true)
    }

    const openEditModal = (service: any) => {
        setEditMode(true)
        setCurrentServiceId(service.id)
        setNewService({
            name: service.name,
            price: service.base_price.toString(),
            screens: service.max_screens.toString()
        })
        setIsDialogOpen(true)
    }

    const closeModal = () => {
        setIsDialogOpen(false)
        setEditMode(false)
        setCurrentServiceId(null)
        setNewService({ name: "", price: "", screens: "4" })
    }

    const handleDelete = async (id: string) => {
        // In a real app, showing an alert Dialog is better, but keeping confirm for MVP speed
        const confirm = window.confirm("Tem certeza? Isso apagará todas as contas e perfis vinculados.")
        if (!confirm) return

        try {
            // MANUAL CASCADE DELETE:
            // Service -> Accounts -> Profiles -> Subscriptions
            // We must delete Subscriptions first because the DB Constraint blocks Profile deletion.

            // 1. Get Accounts
            const { data: accounts } = await supabase.from('accounts').select('id').eq('service_id', id)
            if (accounts && accounts.length > 0) {
                const accountIds = accounts.map(a => a.id)

                // 2. Get Profiles
                const { data: profiles } = await supabase.from('profiles').select('id').in('account_id', accountIds)

                if (profiles && profiles.length > 0) {
                    const profileIds = profiles.map(p => p.id)

                    // 3. Delete Subscriptions
                    const { error: subError } = await supabase.from('subscriptions').delete().in('profile_id', profileIds)
                    if (subError) throw subError
                }
            }

            // 4. Delete Service (DB Cascade handles Service -> Accounts -> Profiles)
            const { error } = await supabase.from('services').delete().eq('id', id)
            if (error) {
                throw error
            } else {
                setServices(services.filter(s => s.id !== id))
                toast.success("Serviço removido e dados limpos.")
            }
        } catch (err: any) {
            console.error("Delete error:", err)
            toast.error("Erro ao deletar", { description: err.message })
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Serviços</h1>
                    <p className="text-zinc-400">Gerencie os catálogos de streaming.</p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={(open) => !open && closeModal()}>
                    <DialogTrigger asChild>
                        <Button onClick={openCreateModal} className="gap-2 bg-purple-600 hover:bg-purple-500 shadow-[0_0_15px_rgba(147,51,234,0.3)] border-0">
                            <Plus className="h-4 w-4" /> Novo Serviço
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-zinc-950 border-white/10 text-zinc-100">
                        <DialogHeader>
                            <DialogTitle className="text-white">{editMode ? "Editar Serviço" : "Adicionar Serviço"}</DialogTitle>
                            <DialogDescription className="text-zinc-500">
                                {editMode ? "Altere as informações do serviço abaixo." : "Cadastre um novo serviço para revenda."}
                            </DialogDescription>
                        </DialogHeader>
                        <div className="grid gap-4 py-4">
                            <div className="grid gap-2">
                                <Label htmlFor="name" className="text-zinc-300">Nome do Serviço</Label>
                                <Input id="name" className="bg-zinc-900/50 border-white/10 text-white" placeholder="Ex: Netflix 4K" value={newService.name} onChange={e => setNewService({ ...newService, name: e.target.value })} />
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="price" className="text-zinc-300">Custo Base (R$)</Label>
                                    <Input id="price" className="bg-zinc-900/50 border-white/10 text-white" type="number" placeholder="55.90" value={newService.price} onChange={e => setNewService({ ...newService, price: e.target.value })} />
                                </div>
                                <div className="grid gap-2">
                                    <Label htmlFor="screens" className="text-zinc-300">Qtd. Telas Padrão</Label>
                                    <Input id="screens" className="bg-zinc-900/50 border-white/10 text-white" type="number" placeholder="4" value={newService.screens} onChange={e => setNewService({ ...newService, screens: e.target.value })} />
                                </div>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" className="border-white/10 bg-transparent text-white hover:bg-white/5" onClick={closeModal}>Cancelar</Button>
                            <Button className="bg-purple-600 hover:bg-purple-500" onClick={handleSave}>{editMode ? "Salvar Alterações" : "Salvar no Banco"}</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            {loading ? (
                <div className="flex justify-center p-8"><Loader2 className="animate-spin text-purple-500" /></div>
            ) : (
                <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-4">
                    {services.length === 0 && <p className="text-zinc-500 col-span-3">Nenhum serviço encontrado. Crie o primeiro.</p>}
                    {services.map((service) => (
                        <Card key={service.id} className="bg-zinc-900/50 border-white/5 backdrop-blur-md shadow-lg hover:bg-zinc-900/70 transition-all duration-300 group cursor-pointer">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-lg font-bold text-white group-hover:text-purple-400 transition-colors">{service.name}</CardTitle>
                                <Server className="h-5 w-5 text-zinc-600 group-hover:text-purple-500 transition-colors" />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold text-white">R$ {Number(service.base_price).toFixed(2)}</div>
                                <p className="text-xs text-zinc-500 mt-1">
                                    Base de {service.max_screens} Telas
                                </p>
                            </CardContent>
                            <CardFooter className="flex justify-end gap-2">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-600 hover:text-white hover:bg-white/5" onClick={() => openEditModal(service)}><Edit className="h-4 w-4" /></Button>
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-zinc-600 hover:text-red-500 hover:bg-red-500/10" onClick={() => handleDelete(service.id)}><Trash2 className="h-4 w-4" /></Button>
                            </CardFooter>
                        </Card>
                    ))}
                </div>
            )}
        </div>
    )
}

