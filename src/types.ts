export interface User {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
}

export interface Product {
  id: string;
  name: string;
  type: "toner" | "cilindro";
  brand: string;
  model: string;
  code: string;
  stock: number;
  minStock: number;
  price: number;
  compatibilities: string[];
  color?: "preto" | "amarelo" | "magenta" | "azul";
  imgUrl?: string;
}

export interface Movimentacao {
  id: string;
  productId: string;
  productName: string;
  productType: "toner" | "cilindro";
  type: "entrada" | "saida";
  quantity: number;
  location: string;
  reason: string;
  notes: string;
  user: string;
  date: string;
}

export interface Impressora {
  id: string;
  name: string;
  model: string;
  serialNumber: string;
  location: string;
  compatibleSupplies: string[];
  status: "operacional" | "manutencao";
  isColor: boolean;
}

export interface SolicitacaoItem {
  supplyType: "toner" | "cilindro";
  color?: "preto" | "amarelo" | "magenta" | "azul";
  quantity: number;
  productId?: string;
  productName?: string;
}

export interface Solicitacao {
  id: string;
  printerId: string;
  printerName: string;
  printerModel: string;
  items: SolicitacaoItem[];
  reason: string;
  status: "pendente" | "entregue";
  requestDate: string;
  deliveryDate?: string;
  deliveryDays?: number;
  user: string;
}
