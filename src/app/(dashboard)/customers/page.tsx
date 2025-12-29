"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Plus, User, MessageCircle, Mail, Loader2, Trash2 } from "lucide-react"
import { toast } from "sonner"

export default function CustomersPage() {
    const [customers, setCustomers] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [newCustomer, setNewCustomer] = useState({ name: "", whatsapp: "", email: "" })

    useEffect(() => {
        fetchCustomers()
    }, [])

    async function fetchCustomers() {
        setLoading(true)
        try {
            const { data, error } = await supabase
                .from('customers')
                .select('*')
                .order('created_at', { ascending: false })

            if (error) throw error
            setCustomers(data || [])
        } catch (error: any) {
            console.error("Supabase Error:", error)
            toast.error("Erro ao carregar clientes", { description: error.message })
        }
        setLoading(false)
    }

    const handleCreate = async () => {
        if (!newCustomer.name) return

        try {
            // 1. Validate WhatsApp Number
            const validationRes = await fetch('http://localhost:3001/validate-contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ number: newCustomer.whatsapp })
            })

            // If validation service is down, we show a toast
            if (!validationRes.ok) {
                const validationData = await validationRes.json().catch(() => ({}))
                toast.error("Erro na validação", { description: validationData.error || "Serviço de WhatsApp indisponível." })
                return
            }

            const validationData = await validationRes.json()

            if (!validationData.exists) {
                toast.error("Número Inválido", { description: "Este número não possui conta no WhatsApp. Verifique e tente novamente." })
                return
            }

            // 2. Use the CORRECT JID returned by the API
            const finalWhatsapp = validationData.jid.split('@')[0]

            const customerToSave = {
                ...newCustomer,
                whatsapp: finalWhatsapp
            }

            const { data, error } = await supabase
                .from('customers')
                .insert([customerToSave])
                .select()

            if (error) throw error

            if (data) setCustomers([data[0], ...customers])
            setIsDialogOpen(false)
            setNewCustomer({ name: "", whatsapp: "", email: "" })
            toast.success("WhatsApp Validado", { description: "Cliente salvo com sucesso!" })

        } catch (error: any) {
            toast.error("Erro ao salvar", { description: error.message })
        }
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Tem certeza que deseja apagar este cliente?")) return

        try {
            const { error } = await supabase.from('customers').delete().eq('id', id)
            if (error) throw error
            setCustomers(customers.filter(c => c.id !== id))
            toast.success("Cliente removido")
        } catch (error: any) {
            toast.error("Erro ao apagar", { description: error.message })
        }
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Clientes</h1>
                    <p className="text-zinc-400">Base de contatos e assinantes.</p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="gap-2 bg-purple-600 hover:bg-purple-500 shadow-[0_0_15px_rgba(147,51,234,0.3)] border-0">
                            <Plus className="h-4 w-4" /> Novo Cliente
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-zinc-950 border-white/10">
                        <DialogHeader>
                            <DialogTitle className="text-white">Novo Cliente</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label className="text-zinc-300">Nome Completo</Label>
                                <Input className="bg-zinc-900/50 border-white/10 text-white" value={newCustomer.name} onChange={e => setNewCustomer({ ...newCustomer, name: e.target.value })} placeholder="Ex: Lucas Pereira" />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-zinc-300">WhatsApp</Label>
                                <Input className="bg-zinc-900/50 border-white/10 text-white" value={newCustomer.whatsapp} onChange={e => setNewCustomer({ ...newCustomer, whatsapp: e.target.value })} placeholder="5511999..." />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-zinc-300">Email (Opcional)</Label>
                                <Input className="bg-zinc-900/50 border-white/10 text-white" value={newCustomer.email} onChange={e => setNewCustomer({ ...newCustomer, email: e.target.value })} placeholder="email@exemplo.com" />
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" className="border-white/10 bg-transparent text-white hover:bg-white/5" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                            <Button className="bg-purple-600 hover:bg-purple-500" onClick={handleCreate}>Cadastrar</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <Card className="bg-zinc-900/50 border-white/5 backdrop-blur-md shadow-lg">
                {loading ? (
                    <div className="flex justify-center p-8"><Loader2 className="animate-spin text-purple-500" /></div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow className="border-white/5 hover:bg-white/5">
                                <TableHead className="text-zinc-400">Nome</TableHead>
                                <TableHead className="text-zinc-400">Contato</TableHead>
                                <TableHead className="text-zinc-400">Email</TableHead>
                                <TableHead className="text-right text-zinc-400">Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {customers.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center h-24 text-zinc-500">Nenhum cliente cadastrado.</TableCell>
                                </TableRow>
                            )}
                            {customers.map((c) => (
                                <TableRow key={c.id} className="border-white/5 hover:bg-white/5">
                                    <TableCell className="font-medium flex items-center gap-3 text-zinc-200">
                                        <div className="bg-purple-500/10 p-2 rounded-full"><User className="h-4 w-4 text-purple-500" /></div>
                                        {c.name}
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2 text-emerald-500">
                                            <MessageCircle className="h-4 w-4" />
                                            {c.whatsapp}
                                        </div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-2 text-zinc-400">
                                            <Mail className="h-4 w-4" />
                                            {c.email}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)} className="hover:bg-red-500/10 hover:text-red-500 text-zinc-500">
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </Card>
        </div>
    )
}
