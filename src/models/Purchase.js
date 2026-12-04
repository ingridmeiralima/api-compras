const { createLogger } = require('../utils/logger');

const logger = createLogger('Models', 'Purchase');

const PAYMENT_METHODS = Object.freeze(['pix', 'credit_card', 'debit_card', 'boleto']);
const STATUS = Object.freeze({ PAID: 'paid' });
const MAX_ITEMS = 50;

/** Arredonda valores monetários para 2 casas decimais. */
function money(value) {
  return Math.round(value * 100) / 100;
}

class Purchase {
  /**
   * @param {object} props
   * @param {Array<{productId:number, productName:string, unitPrice:number, quantity:number, subtotal:number}>} props.items
   */
  constructor({ id, userId, items, paymentMethod, status = STATUS.PAID, createdAt = new Date().toISOString() }) {
    this.id = id;
    this.userId = userId;
    this.items = items;
    this.paymentMethod = paymentMethod;
    this.status = status;
    this.totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
    this.total = money(items.reduce((sum, item) => sum + item.subtotal, 0));
    this.createdAt = createdAt;
  }

  /** Monta um item da compra guardando o nome e o preço do produto no momento da compra. */
  static buildItem(product, quantity) {
    return {
      productId: product.id,
      productName: product.name,
      unitPrice: product.price,
      quantity,
      subtotal: money(product.price * quantity),
    };
  }

  /** Valida o corpo de uma nova compra. Retorna a lista de erros (vazia = válido). */
  static validate(data = {}) {
    const errors = [];
    const { items, paymentMethod } = data;

    if (!Array.isArray(items) || items.length === 0) {
      errors.push({ field: 'items', message: 'A compra deve ter ao menos um item' });
    } else if (items.length > MAX_ITEMS) {
      errors.push({ field: 'items', message: `A compra pode ter no máximo ${MAX_ITEMS} itens` });
    } else {
      const seen = new Set();
      items.forEach((item, index) => {
        if (!item || typeof item !== 'object') {
          errors.push({ field: `items[${index}]`, message: 'Item inválido' });
          return;
        }
        if (!Number.isInteger(item.productId) || item.productId <= 0) {
          errors.push({ field: `items[${index}].productId`, message: 'productId deve ser um inteiro positivo' });
        } else if (seen.has(item.productId)) {
          errors.push({ field: `items[${index}].productId`, message: 'Produto repetido na compra; some as quantidades em um único item' });
        } else {
          seen.add(item.productId);
        }
        if (!Number.isInteger(item.quantity) || item.quantity < 1) {
          errors.push({ field: `items[${index}].quantity`, message: 'quantity deve ser um inteiro maior ou igual a 1' });
        }
      });
    }

    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      errors.push({ field: 'paymentMethod', message: `Forma de pagamento deve ser uma de: ${PAYMENT_METHODS.join(', ')}` });
    }

    if (errors.length) logger.debug('Compra reprovada na validação', { errors });
    return errors;
  }
}

Purchase.PAYMENT_METHODS = PAYMENT_METHODS;
Purchase.STATUS = STATUS;

module.exports = Purchase;
