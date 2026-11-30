import api from './axios';

export async function sendContact(form) {
    const response = await api.post('/contact', form);
    return response.data;
}

export async function sendCustomOrder(form) {
    const response = await api.post('/custom-orders', form);
    return response.data;
}
