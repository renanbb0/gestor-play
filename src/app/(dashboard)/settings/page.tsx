"use client"

import { WhatsAppConnection } from "@/components/dashboard/whatsapp-connection"
import { Separator } from "@/components/ui/separator"

export default function SettingsPage() {
    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Configurações</h1>
                <p className="text-muted-foreground">
                    Gerencie suas integrações e preferências do sistema.
                </p>
            </div>
            <Separator className="my-6" />

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <div className="md:col-span-2">
                    <h2 className="text-lg font-medium mb-4">Integrações de Mensagem</h2>
                    <div className="grid gap-4 md:grid-cols-2">
                        <WhatsAppConnection />

                        {/* Future Integrations */}
                        <div className="border border-dashed rounded-xl p-6 flex items-center justify-center text-muted-foreground bg-muted/20">
                            <p className="text-sm">Integração com Gateway de Pagamento (Em Breve)</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
