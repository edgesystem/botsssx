const mysql = require('mysql2/promise');

class DatabaseFactory {
  constructor() {
    this.pools = new Map();
  }

  createMySQLPool(config, logger = console) {
    const poolKey = `${config.host}:${config.port}:${config.database}`;

    if (this.pools.has(poolKey)) {
      logger.info?.('Retornando pool de conexão MySQL existente');
      return this.pools.get(poolKey);
    }

    const poolConfig = {
      host: config.host || 'localhost',
      user: config.user || 'root',
      password: config.password || '',
      database: config.database,
      port: config.port || 3306,
      connectionLimit: config.connectionLimit || 10,
      queueLimit: config.queueLimit || 0,
      waitForConnections: config.waitForConnections !== false,
      enableKeepAlive: config.enableKeepAlive !== false,
      keepAliveInitialDelay: config.keepAliveInitialDelay || 10000,
      acquireTimeout: config.acquireTimeout || 60000,
      timeout: config.timeout || 60000,
      idleTimeout: config.idleTimeout || 60000,
      charset: config.charset || 'utf8mb4',
      timezone: config.timezone || '+00:00'
    };

    const pool = mysql.createPool(poolConfig);

    const reconnectWithBackoff = async (attempt = 1, maxAttempts = 10) => {
      const delay = Math.min(1000 * Math.pow(2, attempt), 30000);
      
      try {
        const connection = await pool.getConnection();
        await connection.ping();
        connection.release();
        logger.info?.('Conexão MySQL restabelecida com sucesso');
        return true;
      } catch (error) {
        if (attempt >= maxAttempts) {
          logger.error?.('Número máximo de tentativas de reconexão atingido', { error: error.message });
          return false;
        }
        
        logger.warn?.(`Tentativa de reconexão ${attempt}/${maxAttempts} falhou. Aguardando ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return reconnectWithBackoff(attempt + 1, maxAttempts);
      }
    };

    pool.on('connection', (connection) => {
      logger.debug?.('Nova conexão MySQL estabelecida');
    });

    pool.on('acquire', (connection) => {
      logger.debug?.('Conexão MySQL adquirida do pool');
    });

    pool.on('release', (connection) => {
      logger.debug?.('Conexão MySQL retornada ao pool');
    });

    pool.on('enqueue', () => {
      logger.debug?.('Aguardando conexão MySQL disponível');
    });

    const enhancedPool = {
      pool,
      
      async query(sql, params = []) {
        const startTime = Date.now();
        try {
          const [rows, fields] = await pool.execute(sql, params);
          const queryTime = Date.now() - startTime;
          
          if (queryTime > 1000) {
            logger.warn?.(`Query lenta detectada (${queryTime}ms)`, { 
              sql: sql.substring(0, 100) 
            });
          }
          
          return [rows, fields];
        } catch (error) {
          const queryTime = Date.now() - startTime;
          logger.error?.(`Erro na query (${queryTime}ms)`, {
            error: error.message,
            sql: sql.substring(0, 100)
          });
          
          if (error.code === 'PROTOCOL_CONNECTION_LOST' || 
              error.code === 'ECONNREFUSED' ||
              error.code === 'ETIMEDOUT') {
            await reconnectWithBackoff();
          }
          
          throw error;
        }
      },

      async transaction(callback) {
        const connection = await pool.getConnection();
        try {
          await connection.beginTransaction();
          const result = await callback(connection);
          await connection.commit();
          return result;
        } catch (error) {
          await connection.rollback();
          logger.error?.('Erro na transação, rollback executado', { error: error.message });
          throw error;
        } finally {
          connection.release();
        }
      },

      async healthCheck() {
        try {
          const connection = await pool.getConnection();
          await connection.ping();
          const [[result]] = await connection.query('SELECT 1 as health');
          connection.release();
          
          return {
            healthy: result.health === 1,
            timestamp: new Date().toISOString(),
            pool: this.getPoolStats()
          };
        } catch (error) {
          logger.error?.('Health check falhou', { error: error.message });
          await reconnectWithBackoff();
          return {
            healthy: false,
            error: error.message,
            timestamp: new Date().toISOString()
          };
        }
      },

      getPoolStats() {
        return {
          allConnections: pool.pool._allConnections?.length || 0,
          acquiringConnections: pool.pool._acquiringConnections?.length || 0,
          freeConnections: pool.pool._freeConnections?.length || 0,
          connectionQueue: pool.pool._connectionQueue?.length || 0
        };
      },

      async end() {
        try {
          await pool.end();
          this.pools.delete(poolKey);
          logger.info?.('Pool de conexões MySQL fechado');
        } catch (error) {
          logger.error?.('Erro ao fechar pool de conexões', { error: error.message });
          throw error;
        }
      }
    };

    this.pools.set(poolKey, enhancedPool);
    logger.info?.('Novo pool de conexões MySQL criado', { host: config.host, database: config.database });

    return enhancedPool;
  }

  async closeAll() {
    const closePromises = Array.from(this.pools.values()).map(pool => pool.end());
    await Promise.all(closePromises);
  }
}

const dbFactory = new DatabaseFactory();

module.exports = {
  createMySQLPool: (config, logger) => dbFactory.createMySQLPool(config, logger),
  DatabaseFactory
};
