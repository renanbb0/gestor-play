export type Service = {
    id: string
    name: string
    logo_url?: string
    base_price: number
    max_screens: number // Useful for auto-generating profiles
    created_at: string
}

export type Account = {
    id: string
    service_id: string
    email_login: string
    password_current: string
    renewal_date?: string
    technical_notes?: string
    created_at: string

    // Relations
    service?: Service
    profiles?: Profile[]
}

export type ProfileStatus = 'available' | 'occupied' | 'suspended'

export type Profile = {
    id: string
    account_id: string
    profile_name: string
    pin_code?: string
    status: ProfileStatus
    created_at: string

    // Relations
    account?: Account
}

export type Customer = {
    id: string
    name: string
    whatsapp: string
    email?: string
    created_at: string
}

export type PaymentStatus = 'paid' | 'pending' | 'overdue'

export type Subscription = {
    id: string
    customer_id: string
    profile_id: string
    start_date: string
    due_date: string
    payment_status: PaymentStatus
    active: boolean
    created_at: string

    // Relations
    customer?: Customer
    profile?: Profile
}
