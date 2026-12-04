/**
 * Erro de negócio/esperado. O middleware de erros converte em resposta HTTP.
 */
class AppError extends Error {
  /**
   * @param {string} message Mensagem para o cliente
   * @param {number} statusCode Status HTTP
   * @param {string} code Código estável do erro (ex.: VALIDATION_ERROR)
   * @param {Array|Object} [details] Detalhes adicionais (ex.: lista de campos inválidos)
   */
  constructor(message, statusCode = 400, code = 'BAD_REQUEST', details) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }

  static badRequest(message, details) {
    return new AppError(message, 400, 'VALIDATION_ERROR', details);
  }

  static unauthorized(message = 'Não autenticado') {
    return new AppError(message, 401, 'UNAUTHORIZED');
  }

  static forbidden(message = 'Acesso negado') {
    return new AppError(message, 403, 'FORBIDDEN');
  }

  static notFound(message = 'Recurso não encontrado', details) {
    return new AppError(message, 404, 'NOT_FOUND', details);
  }

  static conflict(message) {
    return new AppError(message, 409, 'CONFLICT');
  }

  static unprocessable(message, details) {
    return new AppError(message, 422, 'UNPROCESSABLE_ENTITY', details);
  }
}

module.exports = AppError;
