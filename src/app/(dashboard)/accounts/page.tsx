"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table"
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Plus, Copy, MonitorPlay, Loader2, LayoutGrid, List, RefreshCcw, AlertTriangle, CalendarIcon, User, Save } from "lucide-react"
import { toast } from "sonner"
import { Calendar } from "@/components/ui/calendar"
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    SheetFooter,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { Card } from "@/components/ui/card"
import { format } from "date-fns"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"

export default function AccountsPage() {
    const [accounts, setAccounts] = useState<any[]>([])
    const [services, setServices] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [isDialogOpen, setIsDialogOpen] = useState(false)
    const [viewMode, setViewMode] = useState<'table' | 'grid'>('grid')

    const [newAccount, setNewAccount] = useState({
        serviceId: "",
        email: "",
        password: "",
        screens: "4",
        cost: "0.00",
        renewalDate: new Date(new Date().setMonth(new Date().getMonth() + 1))
    })

    const [selectedAccount, setSelectedAccount] = useState<any>(null)
    const [isSheetOpen, setIsSheetOpen] = useState(false)
    const [isSaving, setIsSaving] = useState(false)

    // Fetch Accounts and Services on Load
    useEffect(() => {
        fetchData()
    }, [])

    async function fetchData() {
        setLoading(true)
        try {
            // Fetch Services for Dropdown
            const { data: servicesData, error: servicesError } = await supabase.from('services').select('*')

            if (servicesError) throw servicesError
            setServices(servicesData || [])

            // Fetch Accounts with related data
            const { data: accountsData, error: accountsError } = await supabase
                .from('accounts')
                .select(`
                    *,
                    services (name),
                    profiles (id, name, status, pin_code)
                `)
                .order('created_at', { ascending: false })

            if (accountsError) throw accountsError

            setAccounts(accountsData || [])
        } catch (err: any) {
            console.error('Connection failed:', err)
            toast.error("Erro ao carregar dados", { description: err.message })
        }
        setLoading(false)
    }

    // Create Account Logic
    const handleCreate = async () => {
        if (!newAccount.email || !newAccount.serviceId) return

        // Duplicate Check
        const existingAccount = accounts.find(a =>
            a.service_id === newAccount.serviceId &&
            a.email_login.toLowerCase() === newAccount.email.toLowerCase()
        )

        if (existingAccount) {
            const serviceName = existingAccount.services?.name || "este serviço"
            const confirmDup = window.confirm(`Já existe uma conta cadastrada para ${serviceName} com este email.\n\nDeseja adicionar mesmo assim?`)
            if (!confirmDup) return
        }

        const screenCount = parseInt(newAccount.screens) || 1

        try {
            // 1. Create Account
            const { data: accountData, error: accountError } = await supabase
                .from('accounts')
                .insert([
                    {
                        service_id: newAccount.serviceId,
                        email_login: newAccount.email,
                        password_current: newAccount.password,
                        renewal_date: newAccount.renewalDate,
                        cost: parseFloat(newAccount.cost) || 0
                    }
                ])
                .select()
                .single()

            if (accountError) throw accountError

            const accountId = accountData.id

            // 2. Generate Profiles
            const profilesToInsert = Array.from({ length: screenCount }, (_, i) => ({
                account_id: accountId,
                name: `Tela ${i + 1}`,
                pin_code: i === 0 ? "1111" : null,
                status: "available"
            }))

            const { error: profilesError } = await supabase
                .from('profiles')
                .insert(profilesToInsert)

            if (profilesError) throw profilesError

            toast.success("Conta criada!", { description: `${screenCount} telas geradas com sucesso.` })
            setIsDialogOpen(false)
            toast.success("Conta criada!", { description: `${screenCount} telas geradas com sucesso.` })
            setIsDialogOpen(false)
            setNewAccount({
                serviceId: "",
                email: "",
                password: "",
                screens: "4",
                cost: "0.00",
                renewalDate: new Date(new Date().setMonth(new Date().getMonth() + 1))
            })
            fetchData()

        } catch (error: any) {
            console.error(error)
            toast.error("Erro ao criar conta", { description: error.message })
        }
    }

    const copyToClipboard = (text: string) => {
        navigator.clipboard.writeText(text)
        toast.info("Copiado!", { duration: 1500 })
    }

    const handleRenew = async (accountId: string, currentRenewal: string) => {
        const loadingToast = toast.loading("Renovando conta...")
        try {
            const { error } = await supabase.rpc('renew_master_account', {
                account_id: accountId,
                months_to_add: 1
            })

            if (error) throw error

            toast.success("Conta renovada!", { description: "Vencimento estendido em 1 mês." })
            fetchData()
        } catch (err: any) {
            console.error(err)
            toast.error("Erro ao renovar", { description: err.message })
        } finally {
            toast.dismiss(loadingToast)
        }
    }

    const getExpirationStatus = (dateString: string) => {
        if (!dateString) return 'ok'
        const today = new Date()
        const renewal = new Date(dateString)
        const diffTime = renewal.getTime() - today.getTime()
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))

        if (diffDays < 0) return 'expired'
        if (diffDays <= 3) return 'critical'
        if (diffDays <= 7) return 'warning'
        return 'ok'
    }
    const handleSaveProfile = async (profileId: string, updates: any) => {
        setIsSaving(true)
        try {
            const { error } = await supabase
                .from('profiles')
                .update(updates)
                .eq('id', profileId)

            if (error) throw error

            toast.success("Perfil atualizado!")
            // Update local state to reflect changes immediately
            if (selectedAccount) {
                const updatedProfiles = selectedAccount.profiles.map((p: any) =>
                    p.id === profileId ? { ...p, ...updates } : p
                )
                setSelectedAccount({ ...selectedAccount, profiles: updatedProfiles })

                // Also update the main accounts list
                setAccounts(prev => prev.map(acc =>
                    acc.id === selectedAccount.id ? { ...acc, profiles: updatedProfiles } : acc
                ))
            }
        } catch (err: any) {
            console.error(err)
            toast.error("Erro ao atualizar", { description: err.message })
        } finally {
            setIsSaving(false)
        }
    }

    return (
        <div className="space-y-6">
            <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
                <SheetContent className="bg-zinc-950 border-white/10 text-white w-full sm:w-[540px] overflow-y-auto">
                    <SheetHeader>
                        <SheetTitle className="text-white text-2xl">Gerenciar Conta</SheetTitle>
                        <SheetDescription className="text-zinc-500">
                            Configure PINs e status dos perfis para {selectedAccount?.services?.name}.
                        </SheetDescription>
                    </SheetHeader>

                    {selectedAccount && (
                        <div className="mt-8 space-y-8">
                            {/* Account Info */}
                            <div className="bg-zinc-900/50 p-4 rounded-lg border border-white/5 space-y-4">
                                <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider">Dados de Acesso</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div>
                                        <Label className="text-xs text-zinc-500">Email / Login</Label>
                                        <div className="flex items-center gap-2 mt-1">
                                            <code className="bg-black/30 px-2 py-1 rounded text-zinc-200 text-sm flex-1 truncate">
                                                {selectedAccount.email_login}
                                            </code>
                                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => copyToClipboard(selectedAccount.email_login)}>
                                                <Copy className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </div>
                                    <div>
                                        <Label className="text-xs text-zinc-500">Senha Atual</Label>
                                        <div className="flex items-center gap-2 mt-1">
                                            <code className="bg-black/30 px-2 py-1 rounded text-zinc-200 text-sm flex-1 truncate">
                                                {selectedAccount.password_current}
                                            </code>
                                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => copyToClipboard(selectedAccount.password_current)}>
                                                <Copy className="h-3 w-3" />
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Profiles Management */}
                            <div className="space-y-4">
                                <h3 className="text-sm font-medium text-zinc-400 uppercase tracking-wider flex items-center justify-between">
                                    Perfis & PINs
                                    <span className="text-xs normal-case bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded-full border border-purple-500/20">
                                        {selectedAccount.profiles?.length} Telas
                                    </span>
                                </h3>

                                <div className="space-y-3">
                                    {selectedAccount.profiles?.sort((a: any, b: any) => a.name.localeCompare(b.name)).map((profile: any) => (
                                        <div key={profile.id} className="flex items-center gap-4 bg-zinc-900/30 p-3 rounded-lg border border-white/5 hover:border-white/10 transition-colors">
                                            <div className={cn(
                                                "w-10 h-10 rounded-full flex items-center justify-center font-bold text-lg",
                                                profile.status === 'occupied'
                                                    ? "bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-lg shadow-emerald-500/20"
                                                    : "bg-zinc-800 text-zinc-500"
                                            )}>
                                                {profile.name.replace(/\D/g, '')}
                                            </div>

                                            <div className="flex-1 space-y-2">
                                                <div className="flex items-center justify-between">
                                                    <Input
                                                        className="h-7 w-32 bg-transparent border-transparent hover:border-white/10 focus:border-purple-500 px-0 text-sm font-medium text-white transition-all"
                                                        defaultValue={profile.name}
                                                        onBlur={(e) => handleSaveProfile(profile.id, { name: e.target.value })}
                                                    />
                                                    <div className="flex items-center gap-2">
                                                        <span className={cn("text-[10px] uppercase font-bold tracking-wider", profile.status === 'occupied' ? "text-emerald-500" : "text-zinc-500")}>
                                                            {profile.status === 'occupied' ? 'Ocupado' : 'Livre'}
                                                        </span>
                                                        <Switch
                                                            checked={profile.status === 'occupied'}
                                                            onCheckedChange={(checked) => handleSaveProfile(profile.id, { status: checked ? 'occupied' : 'available' })}
                                                            className="data-[state=checked]:bg-emerald-500"
                                                        />
                                                    </div>
                                                </div>

                                                <div className="flex items-center gap-3">
                                                    <div className="relative flex-1">
                                                        <div className="absolute inset-y-0 left-0 pl-2 flex items-center pointer-events-none">
                                                            <span className="text-zinc-500 text-xs font-mono">PIN:</span>
                                                        </div>
                                                        <Input
                                                            className="h-8 pl-10 bg-black/20 border-white/5 text-center font-mono text-zinc-300 focus:text-white focus:bg-black/40 transition-all"
                                                            placeholder="----"
                                                            maxLength={4}
                                                            defaultValue={profile.pin_code}
                                                            onBlur={(e) => handleSaveProfile(profile.id, { pin_code: e.target.value })}
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </SheetContent>
            </Sheet>

            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Contas Principais</h1>
                    <p className="text-zinc-400">Gerencie os logins comprados e suas telas.</p>
                </div>

                <div className="flex items-center gap-2">
                    <div className="flex items-center border border-white/10 rounded-lg p-1 bg-zinc-900/50">
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setViewMode('grid')}
                            className={cn(
                                "h-8 px-2 text-zinc-400 hover:text-white hover:bg-white/5",
                                viewMode === 'grid' && "bg-zinc-800 text-white shadow-sm"
                            )}
                        >
                            <LayoutGrid className="h-4 w-4" />
                        </Button>
                        <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setViewMode('table')}
                            className={cn(
                                "h-8 px-2 text-zinc-400 hover:text-white hover:bg-white/5",
                                viewMode === 'table' && "bg-zinc-800 text-white shadow-sm"
                            )}
                        >
                            <List className="h-4 w-4" />
                        </Button>
                    </div>

                    <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                        <DialogTrigger asChild>
                            <Button className="gap-2 bg-purple-600 hover:bg-purple-500 shadow-[0_0_15px_rgba(147,51,234,0.3)] border-0">
                                <Plus className="h-4 w-4" /> Nova Conta
                            </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-zinc-950 border-white/10 max-w-lg text-zinc-100">
                            <DialogHeader>
                                <DialogTitle className="text-white">Cadastrar Conta</DialogTitle>
                                <DialogDescription className="text-zinc-500">
                                    Adicione o login principal. Os perfis serão gerados automaticamente.
                                </DialogDescription>
                            </DialogHeader>
                            <div className="grid gap-4 py-4">
                                <div className="grid gap-2">
                                    <Label className="text-zinc-300">Serviço</Label>
                                    <Select onValueChange={(v) => {
                                        const s = services.find(srv => srv.id === v)
                                        setNewAccount(prev => ({
                                            ...prev,
                                            serviceId: v,
                                            screens: s?.max_screens?.toString() || "4"
                                        }))
                                    }}>
                                        <SelectTrigger className="bg-zinc-900/50 border-white/10 text-white">
                                            <SelectValue placeholder="Selecione..." />
                                        </SelectTrigger>
                                        <SelectContent className="bg-zinc-950 border-white/10 text-white">
                                            {services.map((s) => (
                                                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="grid gap-2">
                                        <Label className="text-zinc-300">Email / Login</Label>
                                        <Input className="bg-zinc-900/50 border-white/10 text-white" placeholder="user@mail.com" value={newAccount.email} onChange={e => setNewAccount({ ...newAccount, email: e.target.value })} />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label className="text-zinc-300">Senha Atual</Label>
                                        <Input className="bg-zinc-900/50 border-white/10 text-white" type="text" placeholder="pass123" value={newAccount.password} onChange={e => setNewAccount({ ...newAccount, password: e.target.value })} />
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="grid gap-2">
                                        <Label className="text-zinc-300">Quantidade de Telas (Slots)</Label>
                                        <Input
                                            type="number"
                                            value={newAccount.screens}
                                            onChange={e => setNewAccount({ ...newAccount, screens: e.target.value })}
                                            className="bg-zinc-900/50 border-white/10 text-white"
                                        />
                                        <p className="text-xs text-zinc-500">Gera {newAccount.screens} perfis.</p>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label className="text-zinc-300">Custo Mensal (R$)</Label>
                                        <Input
                                            type="number"
                                            value={newAccount.cost}
                                            onChange={e => setNewAccount({ ...newAccount, cost: e.target.value })}
                                            className="bg-zinc-900/50 border-white/10 text-white"
                                            placeholder="0.00"
                                        />
                                    </div>
                                    <div className="grid gap-2">
                                        <Label className="text-zinc-300">Vencimento da Conta Mestra</Label>
                                        <Popover>
                                            <PopoverTrigger asChild>
                                                <Button
                                                    variant={"outline"}
                                                    className={cn(
                                                        "justify-start text-left font-normal bg-zinc-900/50 border-white/10 text-white hover:bg-white/5",
                                                        !newAccount.renewalDate && "text-muted-foreground"
                                                    )}
                                                >
                                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                                    {newAccount.renewalDate ? format(newAccount.renewalDate, "dd/MM/yyyy") : <span>Selecione...</span>}
                                                </Button>
                                            </PopoverTrigger>
                                            <PopoverContent className="w-auto p-0 bg-zinc-950 border-white/10">
                                                <Calendar
                                                    mode="single"
                                                    selected={newAccount.renewalDate}
                                                    onSelect={(date) => date && setNewAccount({ ...newAccount, renewalDate: date })}
                                                    initialFocus
                                                    locale={undefined} // Assuming global locale or default en-US/pt-BR
                                                />
                                            </PopoverContent>
                                        </Popover>
                                    </div>
                                </div>
                            </div>
                            <DialogFooter>
                                <Button variant="outline" className="border-white/10 bg-transparent text-white hover:bg-white/5" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                                <Button className="bg-purple-600 hover:bg-purple-500" onClick={handleCreate}>Gerar Estoque</Button>
                            </DialogFooter>
                        </DialogContent>
                    </Dialog>
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center p-8"><Loader2 className="animate-spin text-purple-500" /></div>
            ) : (
                <>
                    {viewMode === 'table' ? (
                        <div className="border border-white/5 rounded-lg p-2 bg-zinc-900/50 backdrop-blur-md shadow-lg">
                            <Table>
                                <TableHeader>
                                    <TableRow className="border-white/5 hover:bg-white/5">
                                        <TableHead className="text-zinc-400">Serviço</TableHead>
                                        <TableHead className="text-zinc-400">Conta Login</TableHead>
                                        <TableHead className="text-zinc-400">Estoque (Telas)</TableHead>
                                        <TableHead className="text-zinc-400">Custo</TableHead>
                                        <TableHead className="text-zinc-400">Renovação</TableHead>
                                        <TableHead className="text-zinc-400">Ações</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {accounts.length === 0 && (
                                        <TableRow>
                                            <TableCell colSpan={6} className="text-center h-24 text-zinc-500">Nenhuma conta cadastrada.</TableCell>
                                        </TableRow>
                                    )}
                                    {accounts.map((account) => (
                                        <TableRow key={account.id} className="border-white/5 hover:bg-white/5">
                                            <TableCell className="font-medium text-zinc-200">{account.services?.name || '---'}</TableCell>
                                            <TableCell>
                                                <div className="flex flex-col text-sm">
                                                    <span className="flex items-center gap-1 cursor-pointer hover:text-purple-400 text-zinc-300 transition-colors" onClick={() => copyToClipboard(account.email_login)}>
                                                        {account.email_login} <Copy className="h-3 w-3 opacity-50" />
                                                    </span>
                                                    <span className="text-xs text-zinc-500 blur-[2px] hover:blur-none transition-all cursor-pointer">
                                                        {account.password_current}
                                                    </span>
                                                </div>
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex gap-1 flex-wrap w-[180px]">
                                                    {account.profiles && account.profiles.map((p: any) => (
                                                        <div key={p.id} className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-bold border ${p.status === 'occupied' ? 'bg-red-500/10 border-red-500 text-red-500' : 'bg-emerald-500/10 border-emerald-500 text-emerald-500'}`} title={p.status}>
                                                            {p.name.replace("Tela ", "")}
                                                        </div>
                                                    ))}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-zinc-400">
                                                R$ {account.cost}
                                            </TableCell>
                                            <TableCell>
                                                <Badge variant="outline" className="text-yellow-500 border-yellow-500/20 bg-yellow-500/5">
                                                    {format(new Date(account.renewal_date), 'dd/MM/yyyy')}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Button variant="ghost" size="icon" className="hover:bg-purple-500/10 hover:text-purple-400 text-zinc-500">
                                                    <MonitorPlay className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    ) : (
                        <div className="space-y-12">
                            {accounts.length === 0 && (
                                <div className="text-center py-12 text-zinc-500 border border-white/5 rounded-lg bg-zinc-900/50">
                                    Nenhuma conta encontrada.
                                </div>
                            )}

                            {/* Group Logic inside Render */}
                            {Object.entries(
                                accounts.reduce((acc, account) => {
                                    const serviceName = account.services?.name || 'Outros'
                                    if (!acc[serviceName]) acc[serviceName] = []
                                    acc[serviceName].push(account)
                                    return acc
                                }, {} as Record<string, any[]>)
                            ).sort((a, b) => a[0].localeCompare(b[0])).map(([serviceName, serviceAccounts]: [string, any]) => (
                                <div key={serviceName} className="relative">
                                    <div className="flex items-center gap-3 mb-6">
                                        <h2 className="text-2xl font-bold text-white capitalize tracking-tight bg-gradient-to-r from-white to-zinc-500 bg-clip-text text-transparent">
                                            {serviceName}
                                        </h2>
                                        <Badge variant="secondary" className="bg-white/5 text-zinc-400 border-white/10 hover:bg-white/10">
                                            {serviceAccounts.length}
                                        </Badge>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                        {serviceAccounts.map((account: any) => (
                                            <Card key={account.id} className={cn(
                                                "bg-zinc-900/50 border-white/5 p-5 transition-all duration-300 group backdrop-blur-md shadow-lg shadow-black/20 hover:shadow-purple-500/10",
                                                getExpirationStatus(account.renewal_date) === 'expired' && "border-red-500/50 shadow-[0_0_20px_rgba(239,68,68,0.2)]",
                                                getExpirationStatus(account.renewal_date) === 'critical' && "border-yellow-500/50 shadow-[0_0_20px_rgba(234,179,8,0.2)]",
                                                getExpirationStatus(account.renewal_date) === 'warning' && "border-orange-500/30"
                                            )}>
                                                <div className="flex justify-between items-start mb-4">
                                                    <div>
                                                        <h3 className="font-bold text-white text-lg leading-tight mb-1 flex items-center gap-2">
                                                            {account.services?.name}
                                                            {getExpirationStatus(account.renewal_date) === 'expired' && (
                                                                <Badge variant="destructive" className="h-5 text-[10px] px-1.5 uppercase tracking-wide animate-pulse">Vencida</Badge>
                                                            )}
                                                            {getExpirationStatus(account.renewal_date) === 'critical' && (
                                                                <Badge className="h-5 text-[10px] px-1.5 uppercase tracking-wide bg-yellow-500/20 text-yellow-500 border-yellow-500/50 hover:bg-yellow-500/30">Vence Logo</Badge>
                                                            )}
                                                        </h3>
                                                        <div
                                                            className="flex items-center gap-1.5 text-sm text-zinc-400 cursor-pointer hover:text-purple-300 transition-colors"
                                                            onClick={() => copyToClipboard(account.email_login)}
                                                        >
                                                            {account.email_login}
                                                            <Copy className="h-3 w-3 opacity-50" />
                                                        </div>
                                                    </div>
                                                    <Badge variant="outline" className="bg-zinc-950/50 border-white/10 text-zinc-400">
                                                        R$ {account.cost}
                                                    </Badge>
                                                </div>

                                                <div className="mb-6">
                                                    <div className="text-xs text-zinc-500 mb-2 uppercase tracking-wider font-medium">Ocupação (Slots)</div>
                                                    <div className="flex gap-2">
                                                        {account.profiles?.sort((a: any, b: any) => a.name.localeCompare(b.name)).map((p: any) => (
                                                            <TooltipProvider key={p.id}>
                                                                <Tooltip>
                                                                    <TooltipTrigger>
                                                                        <div
                                                                            className={cn(
                                                                                "w-4 h-4 rounded-full transition-all duration-300",
                                                                                p.status === 'occupied'
                                                                                    ? "bg-emerald-500 shadow-[0_0_8px_theme(colors.emerald.500/50)] scale-110 ring-1 ring-emerald-500/50"
                                                                                    : "bg-zinc-800 border border-white/10 hover:bg-zinc-700"
                                                                            )}
                                                                        />
                                                                    </TooltipTrigger>
                                                                    <TooltipContent className="bg-zinc-950 border-white/10 text-white">
                                                                        <p className="font-medium">{p.name}</p>
                                                                        <p className="text-xs text-zinc-400 capitalize">{p.status === 'occupied' ? 'Ocupado (Rendendo)' : 'Livre (Vender)'}</p>
                                                                    </TooltipContent>
                                                                </Tooltip>
                                                            </TooltipProvider>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="flex justify-between items-center pt-4 border-t border-white/5 mt-auto">
                                                    <div className="flex flex-col">
                                                        <span className="text-[10px] text-zinc-500 uppercase">Vencimento</span>
                                                        <div className="flex items-center gap-2">
                                                            <span className={cn(
                                                                "text-xs font-medium",
                                                                getExpirationStatus(account.renewal_date) === 'expired' ? "text-red-500" :
                                                                    getExpirationStatus(account.renewal_date) === 'critical' ? "text-yellow-500" :
                                                                        "text-zinc-400"
                                                            )}>
                                                                {(() => {
                                                                    try {
                                                                        return account.renewal_date ? format(new Date(account.renewal_date), 'dd/MM/yyyy') : '---'
                                                                    } catch {
                                                                        return account.renewal_date || '---'
                                                                    }
                                                                })()}
                                                            </span>
                                                            {(getExpirationStatus(account.renewal_date) === 'expired' || getExpirationStatus(account.renewal_date) === 'critical') && (
                                                                <AlertTriangle className="h-3 w-3 text-current animate-bounce" />
                                                            )}
                                                        </div>
                                                    </div>
                                                    <div className="flex gap-2">
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            className="h-8 w-8 p-0 text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/10"
                                                            onClick={() => handleRenew(account.id, account.renewal_date)}
                                                            title="Renovar (+1 Mês)"
                                                        >
                                                            <RefreshCcw className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            variant="ghost"
                                                            className="h-8 text-zinc-400 hover:text-white hover:bg-white/5"
                                                            onClick={() => {
                                                                setSelectedAccount(account)
                                                                setIsSheetOpen(true)
                                                            }}
                                                        >
                                                            <MonitorPlay className="h-4 w-4 mr-2" /> Gerenciar
                                                        </Button>
                                                    </div>
                                                </div>
                                            </Card>
                                        ))}
                                    </div>
                                    <div className="mt-12 border-b border-white/5 w-full" />
                                </div>
                            ))}
                        </div>
                    )}
                </>
            )}
        </div>
    )
}

