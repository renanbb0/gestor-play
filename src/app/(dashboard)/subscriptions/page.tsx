"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SelectGroup, SelectLabel } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Plus, Loader2, Send, CalendarIcon, Check, X, MessageSquare, ExternalLink } from "lucide-react"
import { toast } from "sonner"
import { format } from "date-fns"
import { ptBR } from "date-fns/locale"
import { cn } from "@/lib/utils"
import { parseTemplate } from "@/lib/templates"

export default function SubscriptionsPage() {
    const [subscriptions, setSubscriptions] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [sendingId, setSendingId] = useState<string | null>(null)

    // Form Dropdown Data
    const [customers, setCustomers] = useState<any[]>([])
    const [services, setServices] = useState<any[]>([])
    const [availableProfiles, setAvailableProfiles] = useState<any[]>([])

    const [newSub, setNewSub] = useState({
        customerId: "",
        serviceId: "",
        profileId: "",
        price: "0.00",
        billingDate: new Date(),
        reminderDays: 2,
        notificationTime: "09:00"
    })

    // Template Logic
    const [templates, setTemplates] = useState<any[]>([])
    const [selectedSubForTemplate, setSelectedSubForTemplate] = useState<any>(null)
    const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false)

    useEffect(() => {
        fetchSubscriptions()
        fetchFormData()
        fetchTemplates()
    }, [])

    async function fetchTemplates() {
        const { data } = await supabase.from('message_templates').select('*').order('title')
        if (data) setTemplates(data)
    }

    async function fetchSubscriptions() {
        setLoading(true)
        try {
            const { data, error } = await supabase
                .from('subscriptions')
                .select(`
                    *,
                    customers (name, whatsapp),
                    profiles (
                        name,
                        accounts (
                            services (name)
                        )
                    )
                `)
                .order('created_at', { ascending: false })

            if (error) throw error

            setSubscriptions(data || [])
        } catch (error: any) {
            console.error("Supabase Error:", error)
            toast.error("Erro ao carregar vendas", { description: error.message })
        }
        setLoading(false)
    }

    async function fetchFormData() {
        try {
            // Customers
            const { data: cust } = await supabase.from('customers').select('*').order('name', { ascending: true })
            if (cust) setCustomers(cust)

            // Services
            const { data: serv } = await supabase.from('services').select('*').order('name', { ascending: true })
            if (serv) setServices(serv)
        } catch (error) {
            console.error("Error fetching form data:", error)
        }
    }

    // Fetch available profiles when Service is selected
    async function fetchAvailableProfiles(serviceId: string) {
        // Find service to auto-fill price logic could go here if we fetched price in services list
        // For now, let's find the service in local state to fill price
        const selectedService = services.find(s => s.id === serviceId)
        if (selectedService) {
            // Basic suggestion logic: use base_price / max_screens? Or full price? 
            // Usually reseller sells for a markup. Let's suggest base_price for now or leave it to user.
            // The user request said: "preencha automaticamente, mas permita que o revendedor edite"
            // Assuming we want to suggest a competitive price or the base price. 
            // Let's use base_price as a placeholder default if available.
            if (selectedService.base_price) {
                setNewSub(prev => ({ ...prev, price: selectedService.base_price.toString() }))
            }
        }

        const { data } = await supabase
            .from('profiles')
            .select(`
                id, name, status, 
                accounts!inner (service_id, email_login, renewal_date)
            `)
            .eq('status', 'available')
            .eq('accounts.service_id', serviceId)

        if (data) setAvailableProfiles(data)
    }

    const handleCreate = async () => {
        if (!newSub.customerId || !newSub.profileId || !newSub.price || !newSub.billingDate) {
            toast.error("Preencha todos os campos obrigatórios")
            return
        }

        try {
            // 1. Create Subscription
            // Logic: `due_date` is the first billing date.
            // `billing_day` is the day of month for recurrent billing.

            const billingDay = newSub.billingDate.getDate()

            const { error: subError } = await supabase
                .from('subscriptions')
                .insert([{
                    customer_id: newSub.customerId,
                    profile_id: newSub.profileId,
                    due_date: format(newSub.billingDate, 'yyyy-MM-dd'), // Force YYYY-MM-DD string
                    payment_status: 'paid',
                    active: true,
                    price: parseFloat(newSub.price),
                    billing_day: billingDay,
                    last_payment_date: new Date().toISOString(),
                    reminder_days_before: newSub.reminderDays,
                    notification_time: newSub.notificationTime
                }])

            if (subError) throw subError

            // 2. Mark Profile as Occupied
            await supabase
                .from('profiles')
                .update({ status: "occupied" })
                .eq("id", newSub.profileId)

            toast.success("Venda realizada com sucesso!")
            setIsDialogOpen(false)
            setNewSub({ customerId: "", serviceId: "", profileId: "", price: "0.00", billingDate: new Date(), reminderDays: 2, notificationTime: "09:00" })
            fetchSubscriptions() // Refresh list

        } catch (error: any) {
            toast.error("Erro ao realizar venda", { description: error.message })
        }
    }

    const handleRenew = async (subId: string) => {
        try {
            const { error } = await supabase.rpc('renew_subscription', { sub_id: subId })
            if (error) throw error

            toast.success("Pagamento confirmado!", { description: "Assinatura renovada por +1 mês." })
            fetchSubscriptions()
        } catch (err: any) {
            toast.error("Erro ao renovar", { description: err.message })
        }
    }

    const handleCancel = async (subId: string) => {
        const confirm = window.confirm("Tem certeza? Isso vai cortar o acesso e liberar a tela para venda.")
        if (!confirm) return

        try {
            const { error } = await supabase.rpc('cancel_and_release', { sub_id: subId })
            if (error) throw error

            toast.success("Assinatura cancelada.", { description: "Tela liberada com sucesso." })
            fetchSubscriptions()
        } catch (err: any) {
            toast.error("Erro ao cancelar", { description: err.message })
        }
    }

    const handleOpenTemplateModal = (sub: any) => {
        setSelectedSubForTemplate(sub)
        setIsTemplateModalOpen(true)
    }

    const handleSendWithTemplate = async (template: any) => {
        if (!selectedSubForTemplate) return

        setIsTemplateModalOpen(false)
        const sub = selectedSubForTemplate

        const phone = sub.customers?.whatsapp?.replace(/\D/g, '')
        if (!phone) {
            toast.error("Erro de envio", { description: "Cliente sem WhatsApp cadastrado." })
            return
        }

        setSendingId(sub.id)

        // Prepare Parsing Data
        const serviceName = sub.profiles?.accounts?.services?.name || "Serviço"
        const dueDateObj = new Date(sub.due_date + 'T12:00:00')
        const dueDate = format(dueDateObj, 'dd/MM/yyyy', { locale: ptBR })
        const price = sub.price ? `R$ ${sub.price}` : "o valor combinado"

        const parseData = {
            customerName: sub.customers?.name?.split(' ')[0] || "Cliente",
            serviceName: serviceName,
            accountLogin: sub.profiles?.accounts?.email_login,
            accountPassword: sub.profiles?.accounts?.password_current,
            profileName: sub.profiles?.name,
            dueDate: dueDate,
            price: price
        }

        const message = parseTemplate(template.content, parseData)

        try {
            const res = await fetch('http://localhost:3001/send-text', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ number: phone, message })
            })

            const data = await res.json()
            if (res.ok) {
                toast.success("Mensagem enviada!", { description: `Template "${template.title}" usado.` })
            } else {
                throw new Error(data.error || "Erro desconhecido")
            }
        } catch (error: any) {
            toast.error("Falha no envio", { description: error.message })
        }
        setSendingId(null)
        setSelectedSubForTemplate(null)
    }

    return (
        <div className="space-y-6">
            {/* Template Selection Modal */}
            <Dialog open={isTemplateModalOpen} onOpenChange={setIsTemplateModalOpen}>
                <DialogContent className="bg-zinc-950 border-white/10 text-white sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Escolha um Modelo de Mensagem</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-3 py-4 max-h-[60vh] overflow-y-auto">
                        {templates.length === 0 && (
                            <div className="text-center text-zinc-500 text-sm py-4">
                                Nenhum modelo cadastrado.
                            </div>
                        )}
                        {templates.map(t => (
                            <Button
                                key={t.id}
                                variant="outline"
                                className="justify-start h-auto py-3 px-4 border-white/10 hover:bg-white/5 hover:border-purple-500/50 text-left whitespace-normal"
                                onClick={() => handleSendWithTemplate(t)}
                            >
                                <div>
                                    <div className="font-semibold text-white mb-1">{t.title}</div>
                                    <div className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">{t.content}</div>
                                </div>
                            </Button>
                        ))}
                    </div>
                </DialogContent>
            </Dialog>

            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Assinaturas</h1>
                    <p className="text-zinc-400">Venda e alocação de telas.</p>
                </div>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="gap-2 bg-purple-600 hover:bg-purple-500 shadow-[0_0_15px_rgba(147,51,234,0.3)] border-0">
                            <Plus className="h-4 w-4" /> Nova Venda
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-zinc-950 border-white/10 text-zinc-100 sm:max-w-[425px]">
                        <DialogHeader>
                            <DialogTitle className="text-white">Nova Assinatura</DialogTitle>
                        </DialogHeader>

                        <div className="space-y-4 py-4">
                            <div className="grid grid-cols-1 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-zinc-300">Cliente</Label>
                                    <Select onValueChange={v => setNewSub({ ...newSub, customerId: v })}>
                                        <SelectTrigger className="bg-zinc-900/50 border-white/10 text-white leading-none h-10">
                                            <SelectValue placeholder="Selecione o Cliente" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-zinc-950 border-white/10 text-white">
                                            {customers.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-zinc-300">Serviço Desejado</Label>
                                    <Select onValueChange={v => {
                                        setNewSub(prev => ({ ...prev, serviceId: v, profileId: "" }))
                                        fetchAvailableProfiles(v)
                                    }}>
                                        <SelectTrigger className="bg-zinc-900/50 border-white/10 text-white leading-none h-10">
                                            <SelectValue placeholder="Selecione o Serviço" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-zinc-950 border-white/10 text-white">
                                            {services.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>

                                {newSub.serviceId && (
                                    <>
                                        <div className="space-y-2">
                                            <Label className="text-zinc-300">Escolha um Perfil Disponível</Label>
                                            <Select onValueChange={v => setNewSub({ ...newSub, profileId: v })}>
                                                <SelectTrigger className="bg-zinc-900/50 border-white/10 text-white leading-none h-10">
                                                    <SelectValue placeholder="Selecione a Tela" />
                                                </SelectTrigger>
                                                <SelectContent className="bg-zinc-950 border-white/10 text-white max-h-[300px]">
                                                    {availableProfiles.length === 0 && <div className="p-2 text-xs text-zinc-500">Nenhuma tela livre neste serviço.</div>}

                                                    {/* Grouping Logic */}
                                                    {Object.entries(availableProfiles.reduce((acc: any, profile: any) => {
                                                        const email = profile.accounts?.email_login || "Outros"
                                                        if (!acc[email]) {
                                                            acc[email] = {
                                                                renewal: profile.accounts?.renewal_date,
                                                                items: []
                                                            }
                                                        }
                                                        acc[email].items.push(profile)
                                                        return acc
                                                    }, {})).map(([email, group]: [string, any]) => (
                                                        <SelectGroup key={email}>
                                                            <SelectLabel className="text-zinc-500 text-[10px] uppercase tracking-wider font-semibold bg-white/5 py-1 px-2 mt-2 mb-1 rounded flex justify-between items-center">
                                                                <span>{email}</span>
                                                                {group.renewal && <span>(Vence {format(new Date(group.renewal), 'dd/MM')})</span>}
                                                            </SelectLabel>
                                                            {group.items
                                                                .sort((a: any, b: any) => a.name.localeCompare(b.name))
                                                                .map((p: any) => (
                                                                    <SelectItem key={p.id} value={p.id} className="cursor-pointer">
                                                                        {p.name}
                                                                    </SelectItem>
                                                                ))}
                                                        </SelectGroup>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label className="text-zinc-300">Avisar quantos dias antes?</Label>
                                                <Input
                                                    type="number"
                                                    min={0}
                                                    max={10}
                                                    className="bg-zinc-900/50 border-white/10 text-white"
                                                    value={newSub.reminderDays}
                                                    onChange={(e) => setNewSub({ ...newSub, reminderDays: parseInt(e.target.value) || 0 })}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-zinc-300">Hora do Disparo</Label>
                                                <Input
                                                    type="time"
                                                    className="bg-zinc-900/50 border-white/10 text-white"
                                                    value={newSub.notificationTime}
                                                    onChange={(e) => setNewSub({ ...newSub, notificationTime: e.target.value })}
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label className="text-zinc-300">Valor Mensal (R$)</Label>
                                                <Input
                                                    type="number"
                                                    className="bg-zinc-900/50 border-white/10 text-white"
                                                    placeholder="0.00"
                                                    value={newSub.price}
                                                    onChange={(e) => setNewSub({ ...newSub, price: e.target.value })}
                                                />
                                            </div>
                                            <div className="space-y-2 flex flex-col">
                                                <Label className="text-zinc-300">Data de Cobrança</Label>
                                                <Popover>
                                                    <PopoverTrigger asChild>
                                                        <Button
                                                            variant={"outline"}
                                                            className={cn(
                                                                "pl-3 text-left font-normal bg-zinc-900/50 border-white/10 text-white hover:bg-zinc-800 hover:text-white",
                                                                !newSub.billingDate && "text-muted-foreground"
                                                            )}
                                                        >
                                                            {newSub.billingDate ? (
                                                                format(newSub.billingDate, "PPP", { locale: ptBR })
                                                            ) : (
                                                                <span>Escolha uma data</span>
                                                            )}
                                                            <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                                        </Button>
                                                    </PopoverTrigger>
                                                    <PopoverContent className="w-auto p-0 bg-zinc-950 border-white/10 text-zinc-100" align="start">
                                                        <Calendar
                                                            mode="single"
                                                            selected={newSub.billingDate}
                                                            onSelect={(date) => date && setNewSub({ ...newSub, billingDate: date })}
                                                            locale={ptBR}
                                                            initialFocus
                                                        />
                                                    </PopoverContent>
                                                </Popover>
                                            </div>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                        <DialogFooter>
                            <Button className="bg-purple-600 hover:bg-purple-500 w-full md:w-auto" onClick={handleCreate}>Confirmar Venda</Button>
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
                                <TableHead className="text-zinc-400">Cliente</TableHead>
                                <TableHead className="text-zinc-400">Serviço / Tela</TableHead>
                                <TableHead className="text-zinc-400">Valor</TableHead>
                                <TableHead className="text-zinc-400">Status</TableHead>
                                <TableHead className="text-zinc-400">Próx. Vencimento</TableHead>
                                <TableHead className="text-right text-zinc-400">Ações</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {subscriptions.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center h-24 text-zinc-500">Nenhuma venda registrada.</TableCell>
                                </TableRow>
                            )}
                            {subscriptions.map((s) => (
                                <TableRow key={s.id} className="border-white/5 hover:bg-white/5">
                                    <TableCell className="font-medium text-zinc-200">{s.customers?.name || "Desconhecido"}</TableCell>
                                    <TableCell>
                                        <div className="flex flex-col">
                                            <span className="text-zinc-300">{s.profiles?.accounts?.services?.name || "---"}</span>
                                            <span className="text-xs text-zinc-500">{s.profiles?.name || "---"}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-zinc-300">
                                        {s.price ? `R$ ${s.price}` : '-'}
                                    </TableCell>
                                    <TableCell>
                                        <Badge className={`
                                            ${s.active ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-red-500/10 text-red-500'}
                                        `}>
                                            {s.active ? "Ativo" : "Inativo"}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-zinc-400">
                                        {/* Noon Fix applied here for Display */}
                                        {format(new Date(s.due_date + 'T12:00:00'), 'dd/MM/yyyy')}
                                        <span className="text-xs text-zinc-600 ml-2">(Dia {s.billing_day})</span>
                                    </TableCell>
                                    <TableCell className="text-right flex justify-end gap-2">

                                        {/* Action: Renew */}
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-8 w-8 text-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-400"
                                            title="Confirmar Pagamento (Renovar)"
                                            onClick={() => handleRenew(s.id)}
                                            disabled={!s.active}
                                        >
                                            <Check className="h-4 w-4" />
                                        </Button>

                                        {/* Action: Send Billing */}
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-8 w-8 text-blue-500 hover:bg-blue-500/10 hover:text-blue-400"
                                            title="Enviar Mensagem (WhatsApp)"
                                            onClick={() => handleOpenTemplateModal(s)}
                                            disabled={sendingId === s.id || !s.active}
                                        >
                                            {sendingId === s.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageSquare className="h-4 w-4" />}
                                        </Button>

                                        {/* Action: Cancel */}
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-8 w-8 text-red-500 hover:bg-red-500/10 hover:text-red-400"
                                            title="Cancelar Assinatura"
                                            onClick={() => handleCancel(s.id)}
                                        >
                                            <X className="h-4 w-4" />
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
