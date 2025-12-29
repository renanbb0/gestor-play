export const TEMPLATE_VARIABLES = [
    { key: "{primeiro_nome}", label: "Primeiro Nome", example: "Joãozinho" },
    { key: "{saudacao}", label: "Saudação Auto", example: "Bom dia" },
    { key: "{servico}", label: "Serviço", example: "Netflix" },
    { key: "{login}", label: "Login", example: "user@mail.com" },
    { key: "{senha}", label: "Senha", example: "123456" },
    { key: "{tela}", label: "Tela/Perfil", example: "Tela 1" },
    { key: "{vencimento}", label: "Vencimento", example: "28/01/2026" },
    { key: "{valor}", label: "Valor", example: "R$ 35,00" },
]

function getGreeting() {
    const hour = new Date().getHours()
    if (hour < 12) return "Bom dia"
    if (hour < 18) return "Boa tarde"
    return "Boa noite"
}

export function parseTemplate(template: string, data: any) {
    let parsed = template

    const replacements: Record<string, string> = {
        "{primeiro_nome}": data.customerName || "",
        "{saudacao}": getGreeting(),
        "{servico}": data.serviceName || "",
        "{login}": data.accountLogin || "",
        "{senha}": data.accountPassword || "",
        "{tela}": data.profileName || "",
        "{vencimento}": data.dueDate || "",
        "{valor}": data.price || "",
    }

    Object.entries(replacements).forEach(([key, value]) => {
        parsed = parsed.replaceAll(key, value)
    })

    return parsed
}
