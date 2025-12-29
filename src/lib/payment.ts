export const paymentService = {
    createPixParams: async (amount: number, description: string) => {
        console.log(`[Payment Mock] Generating PIX for R$ ${amount} - ${description}`)
        return {
            txid: Math.random().toString(),
            qrCode: "00020126580014BR.GOV.BCB.PIX...",
            copyPaste: "00020126580014BR.GOV.BCB.PIX..."
        }
    },

    checkStatus: async (txid: string) => {
        return { status: "approved" }
    }
}
