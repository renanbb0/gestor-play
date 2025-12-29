const cron = require('node-cron');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return "Bom dia";
    if (hour < 18) return "Boa tarde";
    return "Boa noite";
}

function parseTemplate(templateContent, data) {
    let parsed = templateContent;
    const replacements = {
        "{primeiro_nome}": data.customerName || "",
        "{saudacao}": getGreeting(),
        "{servico}": data.serviceName || "",
        "{login}": data.accountLogin || "",
        "{senha}": data.accountPassword || "",
        "{tela}": data.profileName || "",
        "{vencimento}": data.dueDate || "",
        "{valor}": data.price || "",
    };

    Object.entries(replacements).forEach(([key, value]) => {
        parsed = parsed.replaceAll(key, value);
    });

    return parsed;
}

function startScheduler(sock) {
    console.log("📅 Scheduler de Cobrança Iniciado (Modo Minuto a Minuto)...");

    // Cron a cada minuto (* * * * *)
    cron.schedule('* * * * *', async () => {
        // 1. FORÇAR Timezone Brasil para "Agora"
        const now = new Date();
        const timeString = now.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
        const [hora, minuto] = timeString.split(':');
        const horaBrasil = `${hora}:${minuto}`; // "HH:mm"

        // Debug: Heartbeat Vital
        console.log(`⏰ CRON RODANDO. Hora Brasil: ${horaBrasil}`);

        try {
            // 2. Buscar Template de Cobrança
            const { data: templates } = await supabase
                .from('message_templates')
                .select('*')
                .eq('category', 'Cobrança')
                .order('created_at', { ascending: false })
                .limit(1);

            const billingTemplate = templates && templates.length > 0 ? templates[0] : null;

            if (billingTemplate) {
                console.log(`📝 Usando Template: "${billingTemplate.title}"`);
            } else {
                console.log(`⚠️ Nenhum template de 'Cobrança' encontrado. Usando padrão.`);
            }

            // 3. Query Simplificada (Busca por Hora exata)
            const { data: subscriptions, error } = await supabase
                .from('subscriptions')
                .select(`
                    id,
                    price,
                    due_date,
                    billing_day,
                    reminder_days_before,
                    notification_time,
                    customers (name, whatsapp),
                    profiles (
                        name,
                        accounts (email_login, password_current, services (name))
                    )
                `)
                .eq('active', true);

            if (error) throw error;

            // 4. Filtragem "Blindada" (JS)
            const subsToSend = subscriptions.filter(sub => {
                // A. Check de Hora
                const subTime = sub.notification_time || '09:00';
                if (subTime !== horaBrasil) return false;

                // B. Check de Dia
                const reminderDays = sub.reminder_days_before || 0;

                // Criar data baseada em "Agora Brasil" para checagem correta
                const checkDate = new Date(now.toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
                checkDate.setDate(checkDate.getDate() + reminderDays);
                const targetDay = checkDate.getDate();

                return targetDay === sub.billing_day;
            });

            if (subsToSend.length > 0) {
                console.log(`🚀 ENVIANDO ${subsToSend.length} mensagens...`);
            }

            // 5. Envio
            for (const sub of subsToSend) {
                const phone = sub.customers?.whatsapp?.replace(/\D/g, '');

                if (!phone) {
                    console.log(`❌ Cliente ${sub.customers?.name} sem WhatsApp.`);
                    continue;
                }

                // Garantir formato 55 + DDD + Numero
                const fullPhone = phone.length <= 11 && !phone.startsWith('55') ? `55${phone}` : phone;

                const serviceName = sub.profiles?.accounts?.services?.name || "Serviço";

                // Data Formatada
                const dueDateObj = new Date(sub.due_date + 'T12:00:00');
                const dueDateDisplay = dueDateObj.toLocaleDateString('pt-BR');

                const priceDisplay = sub.price ? `R$ ${sub.price}` : "o valor combinado";

                let message = "";

                if (billingTemplate) {
                    // USAR TEMPLATE DINÂMICO
                    const parseData = {
                        customerName: sub.customers?.name?.split(' ')[0] || "Cliente",
                        serviceName: serviceName,
                        accountLogin: sub.profiles?.accounts?.email_login || "",
                        accountPassword: sub.profiles?.accounts?.password_current || "",
                        profileName: sub.profiles?.name || "",
                        dueDate: dueDateDisplay,
                        price: priceDisplay
                    };
                    message = parseTemplate(billingTemplate.content, parseData);
                } else {
                    // MENSAGEM PADRÃO (FALLBACK)
                    message = `Olá ${sub.customers.name}! 🚀\n\nEstamos passando para lembrar que sua assinatura de *${serviceName}* vence dia *${dueDateDisplay}*. Valor: *${priceDisplay}*.\n\nPara garantir que você continue assistindo sem interrupções, faça o pagamento do PIX para manter seu acesso ativo.\n\nObrigado! 😃`;
                }

                // Validação de Número (JID)
                const [onWa] = await sock.onWhatsApp(fullPhone);
                if (onWa && onWa.exists) {
                    await sock.sendMessage(onWa.jid, { text: message });
                    console.log(`✅ Enviado para ${sub.customers.name} (${fullPhone})`);
                } else {
                    console.log(`⚠️ Número não existe no WhatsApp: ${fullPhone}`);
                }
            }

        } catch (error) {
            console.error("❌ Erro no Cron Job:", error);
        }
    });
}

module.exports = { startScheduler };
