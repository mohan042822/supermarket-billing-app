export interface Summary {
  total_orders: number;
  total_revenue: number;
  average_order_value: number;
}

export interface SalesTrend {
  period: string;
  orders: number;
  revenue: number;
}

export interface TopProduct {
  product_id: number;
  product_name: string;
  units_sold: number;
  revenue: number;
}

export interface LowStock {
  product_id: number;
  name: string;
  quantity: number;
  alert?: string;
}