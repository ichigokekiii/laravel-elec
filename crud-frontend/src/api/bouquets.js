import api from './axios';

// every function returns the json body laravel sent

export async function fetchBouquets(params) {
    const response = await api.get('/bouquets', { params });
    return response.data;
}

export async function fetchBouquet(id) {
    const response = await api.get(`/bouquets/${id}`);
    return response.data;
}

export async function createBouquet(formData) {
    const response = await api.post('/bouquets', formData);
    return response.data;
}

// php cannot read files from a real PUT, so post and let laravel treat it as PUT
export async function updateBouquet(id, formData) {
    formData.append('_method', 'PUT');
    const response = await api.post(`/bouquets/${id}`, formData);
    return response.data;
}

export async function deleteBouquet(id) {
    const response = await api.delete(`/bouquets/${id}`);
    return response.data;
}

export async function fetchTrash(page) {
    const response = await api.get('/bouquets/trash', { params: { page } });
    return response.data;
}

export async function restoreBouquet(id) {
    const response = await api.patch(`/bouquets/${id}/restore`);
    return response.data;
}

export async function forceDeleteBouquet(id) {
    const response = await api.delete(`/bouquets/${id}/force`);
    return response.data;
}

export async function fetchCategories() {
    const response = await api.get('/categories');
    return response.data;
}
