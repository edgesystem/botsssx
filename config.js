/**
 * Configuração centralizada para o Bot de Recepção (Boas-Vindas)
 * Lê valores de ambiente com fallbacks seguros
 * Prioriza Secrets do Replit sobre .env
 */

require("dotenv").config();

// Configuração centralizada
const config = {
  // Bot Discord - Prioriza DISCORD_TOKEN (Replit Secrets) sobre DISCORD_BOT_TOKEN (.env)
  token: process.env.DISCORD_TOKEN || process.env.DISCORD_BOT_TOKEN,
  
  // IDs de canais e roles
  welcomeChannel: process.env.WELCOME_CHANNEL_ID,
  welcomeRole: process.env.WELCOME_ROLE_ID || "1347017429548531732",
  securityAlertChannel: process.env.SECURITY_ALERT_CHANNEL_ID || "1346162929208131624",
  
  // Configurações do banco de dados
  database: {
    host: process.env.DB_HOST || "localhost",
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "123123",
    port: Number.parseInt(process.env.DB_PORT || "3306"),
    name: process.env.DB_NAME || "thuglife",
    connectionLimit: 25,
    queueLimit: 50,
    waitForConnections: true,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
  },
  
  // Configurações de performance
  performance: {
    batchSize: 25, // quantidade de membros processados por lote
    concurrentOperations: 5, // operações concorrentes
    messageCacheSize: 100, // número de mensagens a serem buscadas para limpeza
    retryAttempts: 3, // número de tentativas para operações que falham
    retryDelay: 1000, // atraso entre tentativas em ms
    dbQueryTimeout: 5000, // timeout para consultas de banco de dados em ms
    dbConnectionIdleTimeout: 60000 // tempo para desconectar conexões ociosas (1 minuto)
  },
  
  // Configurações de logging
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    silent: process.env.NODE_ENV === 'test'
  }
};

// Validações básicas
if (!config.token) {
  console.error("❌ ERRO: Token do Discord não configurado.");
  console.error("   Configure DISCORD_TOKEN nos Secrets do Replit ou DISCORD_BOT_TOKEN no arquivo .env");
  console.error("");
  console.error("   Como configurar:");
  console.error("   1. Replit Secrets (Recomendado): Adicione DISCORD_TOKEN nos Secrets");
  console.error("   2. Arquivo .env: Crie um arquivo .env com DISCORD_BOT_TOKEN=seu_token_aqui");
  process.exit(1);
}

if (!config.welcomeChannel) {
  console.warn("⚠️  AVISO: ID do canal de boas-vindas não configurado.");
  console.warn("   Execute o comando /setup run no Discord para configurar automaticamente.");
}

module.exports = config;
