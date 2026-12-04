require('dotenv').config();

module.exports = {
  timeout: Number(process.env.TEST_TIMEOUT) || 10000,
  reporter: 'mochawesome',
  'reporter-option': [
    'reportDir=relatorios/mochawesome',
    'reportFilename=relatorio-testes-api',
    'reportTitle=API de Compras - Testes automatizados',
    'reportPageTitle=API de Compras - Testes automatizados',
    'charts=true',
    'code=true',
  ],
};
