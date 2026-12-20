// Colunas da aba "Reservas" — nomes IDÊNTICOS aos cabeçalhos da planilha.
export const COLS = [
  "ROW_ID", "Codigo_Voucher", "Data_Registro", "Vendedor", "Turista", "Whatsapp",
  "Tipo", "Passeio", "Passeio_Detalhe", "Data_Passeio", "Horario_Saida", "Hotel",
  "Quarto", "Qtd_Pessoas", "Valor_Passeio", "Metodo_Pagamento", "Valor_Recebido",
  "Valor_Pendente", "Status_Pagamento", "Status_Reserva", "Motivo_Cancelamento",
  "Obs", "Comprovante_1", "Comprovante_2", "Comprovante_3", "Voucher_Enviado_Em",
];

export const TAB = {
  reservas: "Reservas",
  passeios: "Passeios",
  tipos: "Tipos",
  parametros: "Parametros",
  regras: "Regras",
  motivos: "Motivos_Cancelamento",
  vendedores: "Vendedores",
  hoteis: "Hoteis",
};

export const METODOS = ["Pix", "Cartão de Crédito", "Cartão de Débito", "Dinheiro", "Boleto", "Cortesia"];
export const MAX_VALOR = 20000;
export const SESSION_COOKIE = "ll_session";
export const SESSION_DAYS = 14;
