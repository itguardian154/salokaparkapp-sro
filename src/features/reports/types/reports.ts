export type ReportProduct = {
  nama_produk?: string;
  kategori?: string;
  qty?: number;
  harga?: number;
  total_harga?: number;
};

export type ReportPayment = {
  payment_date?: string | null;
  amount?: number | string | null;
  bank_name?: string | null;
  account_number?: string | null;
  payment_method?: string | null;
  payment_type?: string | null;
  pic_name?: string | null;
};

export type ReportsRecord = ReportProduct & {
  id: number;
  invoice_id: string;
  tanggal_invoice?: string;
  travel_name?: string;
  travel_location?: string;
  customer_name: string;
  customer_location?: string;
  customer_pic?: string;
  customer_contact?: string;
  customer_segment?: string;
  sales_name?: string;
  segment_name?: string;
  tanggal_kedatangan?: string;
  total_invoice?: number;
  sudah_bayar?: number;
  sisa_bayar?: number;
  status_pembayaran?: string;
  products?: ReportProduct[];
  payments?: ReportPayment[];
};
