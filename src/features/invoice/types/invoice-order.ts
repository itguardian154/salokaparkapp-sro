export type InvoiceOrderBonusRule = {
  buyQuantity: number;
  getQuantity: number;
};

export type InvoiceOrder = {
  id: number;
  productId: number;
  product: string;
  description: string;
  quantity: number;
  compliment: number | null;
  bonusRule?: InvoiceOrderBonusRule | null;
  unitPrice: number;
  isTicket: boolean;
  subtotal: number;
};
