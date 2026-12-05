export type ReportProduct = {
  nama_produk?: string;
  qty?: number;
  harga?: number;
  total_harga?: number;
};

export type ReportsRecord = ReportProduct & {
  id: number;
  invoice_id: string;
  tanggal_invoice?: string;
  travel_name?: string;
  customer_name: string;
  sales_name?: string;
  tanggal_kedatangan?: string;
  total_invoice?: number;
  sudah_bayar?: number;
  sisa_bayar?: number;
  status_pembayaran?: string;
  products?: ReportProduct[];
};
