import { apiClient } from './apiClient';
import type { CustomerSummary } from '../types';

export const customerService = {
  async getAllCustomers(): Promise<CustomerSummary[]> {
    const response = await apiClient.get<CustomerSummary[]>('/admin/customers');
    return Array.isArray(response.data) ? response.data : [];
  },
};
