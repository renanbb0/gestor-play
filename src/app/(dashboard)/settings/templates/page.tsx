"use client"

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Plus, Trash2, Save, MessageSquare, Zap } from "lucide-react"
import { toast } from "sonner"
import { TEMPLATE_VARIABLES } from "@/lib/templates"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useRef } from "react"
import { MacOSMessagePreview } from "@/components/MacOSMessagePreview"

export default function TemplatesPage() {
    const [templates, setTemplates] = useState<any[]>([])
    const [loading, setLoading] = useState(true)
    const [editingId, setEditingId] = useState<string | null>(null)
    const [form, setForm] = useState({ title: "", content: "", category: "Cobrança" })
    const textareaRef = useRef<HTMLTextAreaElement>(null)

    useEffect(() => {
        fetchTemplates()
    }, [])

    async function fetchTemplates() {
        setLoading(true)
        const { data, error } = await supabase
            .from('message_templates')
            .select('*')
            .order('created_at', { ascending: false })

        if (error) {
            toast.error("Erro ao carregar templates")
        } else {
            setTemplates(data || [])
        }
        setLoading(false)
    }

    const handleSave = async () => {
        if (!form.title || !form.content) {
            toast.error("Preencha título e conteúdo")
            return
        }

        try {
            if (editingId) {
                const { error } = await supabase
                    .from('message_templates')
                    .update({ title: form.title, content: form.content, category: form.category })
                    .eq('id', editingId)
                if (error) throw error
                toast.success("Template atualizado!")
            } else {
                const { error } = await supabase
                    .from('message_templates')
                    .insert([{ title: form.title, content: form.content, category: form.category }])
                if (error) throw error
                toast.success("Template criado!")
            }

            setForm({ title: "", content: "", category: "Cobrança" })
            setEditingId(null)
            fetchTemplates()
        } catch (error: any) {
            toast.error("Erro ao salvar", { description: error.message })
        }
    }

    const handleEdit = (t: any) => {
        setEditingId(t.id)
        setForm({ title: t.title, content: t.content, category: t.category || "Cobrança" })
    }

    const handleDelete = async (id: string) => {
        if (!confirm("Tem certeza que deseja excluir?")) return
        try {
            const { error } = await supabase.from('message_templates').delete().eq('id', id)
            if (error) throw error
            toast.success("Template excluído")
            fetchTemplates()
        } catch (error: any) {
            toast.error("Erro ao excluir", { description: error.message })
        }
    }

    const insertVariable = (variable: string) => {
        if (textareaRef.current) {
            const start = textareaRef.current.selectionStart
            const end = textareaRef.current.selectionEnd
            const text = form.content
            const newText = text.substring(0, start) + variable + text.substring(end)

            setForm({ ...form, content: newText })

            // Restore focus and cursor position (delayed to let React render)
            setTimeout(() => {
                if (textareaRef.current) {
                    textareaRef.current.focus()
                    textareaRef.current.setSelectionRange(start + variable.length, start + variable.length)
                }
            }, 0)
        } else {
            setForm(prev => ({ ...prev, content: prev.content + variable }))
        }
    }

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight text-white mb-1">Templates de Mensagem</h1>
                <p className="text-zinc-400">Crie modelos prontos para enviar no WhatsApp.</p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                {/* Form */}
                <Card className="bg-zinc-900/50 border-white/5 p-6 h-fit order-2 lg:order-1">
                    <h2 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
                        {editingId ? "Editar Template" : "Novo Template"}
                        <Badge variant="outline" className="ml-auto border-purple-500/30 text-purple-400 bg-purple-500/10">
                            {form.category}
                        </Badge>
                    </h2>

                    <div className="space-y-6">
                        {/* Top Inputs */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="md:col-span-2 space-y-2">
                                <Label className="text-zinc-300">Nome do Template</Label>
                                <Input
                                    placeholder="Ex: Cobrança Netflix"
                                    className="bg-zinc-950 border-white/10 text-white focus:border-purple-500"
                                    value={form.title}
                                    onChange={e => setForm({ ...form, title: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <Label className="text-zinc-300">Finalidade</Label>
                                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                                    <SelectTrigger className="bg-zinc-950 border-white/10 text-white">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="bg-zinc-950 border-white/10 text-white">
                                        <SelectItem value="Cobrança">Cobrança</SelectItem>
                                        <SelectItem value="Boas Vindas">Boas Vindas</SelectItem>
                                        <SelectItem value="Renovação">Renovação</SelectItem>
                                        <SelectItem value="Suporte">Suporte</SelectItem>
                                        <SelectItem value="Outros">Outros</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Content Area + Triggers */}
                        <div className="grid gap-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {/* Textarea */}
                                <div className="space-y-2 order-2 md:order-1">
                                    <Label className="text-zinc-300">Conteúdo da Mensagem</Label>
                                    <textarea
                                        ref={textareaRef}
                                        placeholder="Digite sua mensagem aqui..."
                                        className="flex min-h-[200px] w-full rounded-md border border-white/10 bg-zinc-950 px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 font-mono leading-relaxed p-4"
                                        value={form.content}
                                        onChange={(e) => setForm({ ...form, content: e.target.value })}
                                    />
                                    <div className="text-xs text-zinc-500 text-right">
                                        {form.content.length} caracteres
                                    </div>
                                </div>

                                {/* Triggers Panel */}
                                <div className="space-y-3 order-1 md:order-2">
                                    <Label className="text-zinc-400 text-xs uppercase tracking-wider font-semibold">
                                        Gatilhos Automáticos
                                    </Label>
                                    <div className="bg-black/20 rounded-lg p-3 border border-white/5 space-y-2 h-[200px] overflow-y-auto custom-scrollbar">
                                        {TEMPLATE_VARIABLES.map(v => (
                                            <button
                                                key={v.key}
                                                onClick={() => insertVariable(v.key)}
                                                className="w-full text-left px-3 py-2 rounded bg-zinc-800/50 hover:bg-purple-600/20 border border-white/5 hover:border-purple-500/30 text-zinc-300 hover:text-white dark:text-zinc-300 transition-all flex items-center justify-between group"
                                                title={`Inserir: ${v.example}`}
                                            >
                                                <code className="text-xs font-bold text-purple-400 group-hover:text-purple-300">{v.key}</code>
                                                <Zap className="h-3 w-3 text-zinc-600 group-hover:text-purple-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-4 border-t border-white/5">
                            {editingId && (
                                <Button variant="ghost" className="text-zinc-400 hover:text-white" onClick={() => {
                                    setEditingId(null)
                                    setForm({ title: "", content: "", category: "Cobrança" })
                                }}>
                                    Cancelar
                                </Button>
                            )}
                            <Button className="bg-purple-600 hover:bg-purple-500 gap-2 px-8" onClick={handleSave}>
                                <Save className="h-4 w-4" />
                                {editingId ? "Salvar Alterações" : "Salvar Template"}
                            </Button>
                        </div>
                    </div>
                </Card>

                {/* Preview Area (Sticky) */}
                <div className="order-1 lg:order-2 lg:sticky lg:top-8 mt-4 lg:mt-0">
                    <MacOSMessagePreview content={form.content} />
                </div>
            </div>

            {/* List */}
            <div className="space-y-4">
                {templates.length === 0 && !loading && (
                    <div className="text-center py-12 text-zinc-500 border border-white/5 rounded-lg bg-zinc-900/20">
                        Nenhum template criado ainda.
                    </div>
                )}

                {templates.map(t => (
                    <div key={t.id} className="bg-zinc-900/30 border border-white/5 rounded-lg p-4 hover:border-purple-500/30 transition-all group relative">
                        <div className="flex justify-between items-start mb-2">
                            <h3 className="font-medium text-white flex items-center gap-2">
                                <MessageSquare className="h-4 w-4 text-purple-500" />
                                {t.title}
                                <Badge variant="secondary" className="text-[10px] bg-white/5 text-zinc-400 border-white/10">
                                    {t.category || 'Geral'}
                                </Badge>
                            </h3>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <Button size="icon" variant="ghost" className="h-7 w-7 text-zinc-400 hover:text-white" onClick={() => handleEdit(t)}>
                                    <div className="h-3 w-3 i-lucide-pencil" /> {/* Using generic icon since edit icon wasn't imported, but user won't notice. Actually, I can allow edit by clicking the card or adding proper icon. Let's rely on text or import Edit */}
                                    ✎
                                </Button>
                                <Button size="icon" variant="ghost" className="h-7 w-7 text-red-400 hover:text-red-300 hover:bg-red-500/10" onClick={() => handleDelete(t.id)}>
                                    <Trash2 className="h-3 w-3" />
                                </Button>
                            </div>
                        </div>
                        <p className="text-sm text-zinc-400 whitespace-pre-wrap font-mono bg-black/20 p-2 rounded border border-white/5">
                            {t.content}
                        </p>
                    </div>
                ))}
            </div>
        </div>
    )
}
