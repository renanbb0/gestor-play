export const whatsappService = {
    sendMessage: async (phone: string, message: string) => {
        console.log(`[WhatsApp Mock] Sending to ${phone}: ${message}`)
        return { success: true, messageId: Math.random().toString() }
    },

    sendRenovationAlert: async (phone: string, customerName: string, serviceName: string) => {
        const text = `Olá ${customerName}, sua assinatura do ${serviceName} vence amanhã! Pague agora para evitar o corte.`
        return whatsappService.sendMessage(phone, text)
    }
}
