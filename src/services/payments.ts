import { supabase } from './supabase';

export interface PriceAgreement {
    id: string;
    alert_id: string;
    requester_id: string;
    helper_id: string;
    proposed_price: number;
    agreed_price?: number;
    status: 'pending' | 'accepted' | 'rejected' | 'counter';
    notes?: string;
    created_at: string;
}

// Create price proposal for an alert
export const createPriceProposal = async (
    alertId: string,
    requesterId: string,
    helperId: string,
    proposedPrice: number,
    notes?: string
) => {
    const { data, error } = await supabase
        .from('price_agreements')
        .insert({
            alert_id: alertId,
            requester_id: requesterId,
            helper_id: helperId,
            proposed_price: proposedPrice,
            status: 'pending',
            notes
        })
        .select()
        .single();

    if (error) throw error;
    return data;
};

// Accept price proposal
export const acceptPrice = async (agreementId: string, agreedPrice: number) => {
    const { error } = await supabase
        .from('price_agreements')
        .update({
            agreed_price: agreedPrice,
            status: 'accepted'
        })
        .eq('id', agreementId);

    if (error) throw error;
};

// Reject price proposal
export const rejectPrice = async (agreementId: string) => {
    const { error } = await supabase
        .from('price_agreements')
        .update({ status: 'rejected' })
        .eq('id', agreementId);

    if (error) throw error;
};

// Counter price proposal
export const counterPrice = async (agreementId: string, counterPrice: number, notes?: string) => {
    const { error } = await supabase
        .from('price_agreements')
        .update({
            proposed_price: counterPrice,
            status: 'counter',
            notes
        })
        .eq('id', agreementId);

    if (error) throw error;
};

// Get price agreement for an alert
export const getPriceAgreement = async (alertId: string): Promise<PriceAgreement | null> => {
    const { data, error } = await supabase
        .from('price_agreements')
        .select('*')
        .eq('alert_id', alertId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

    if (error) return null;
    return data;
};

// Get all price agreements for a user
export const getMyPriceAgreements = async (userId: string): Promise<PriceAgreement[]> => {
    const { data, error } = await supabase
        .from('price_agreements')
        .select('*')
        .or(`requester_id.eq.${userId},helper_id.eq.${userId}`)
        .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
};
