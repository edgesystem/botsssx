const { Low } = require('lowdb');
const { JSONFile } = require('lowdb/node');
const path = require('path');
const fs = require('fs');
const { validate } = require('./validator');
const { schemas } = require('./validator');

class ConfigStorage {
  constructor(options = {}) {
    const {
      storagePath = path.join(process.cwd(), 'data', 'config.json'),
      autoSave = true,
      validateOnWrite = true
    } = options;

    this.storagePath = storagePath;
    this.autoSave = autoSave;
    this.validateOnWrite = validateOnWrite;
    this.db = null;
    this.initialized = false;
  }

  async init() {
    if (this.initialized) {
      return;
    }

    const dir = path.dirname(this.storagePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const adapter = new JSONFile(this.storagePath);
    this.db = new Low(adapter, { configs: [], metadata: { version: 1 } });
    
    await this.db.read();

    if (!this.db.data) {
      this.db.data = { configs: [], metadata: { version: 1 } };
      await this.db.write();
    }

    this.initialized = true;
  }

  async ensureInitialized() {
    if (!this.initialized) {
      await this.init();
    }
  }

  _generateConfigKey(botId, guildId) {
    return `${botId}:${guildId}`;
  }

  _findConfigIndex(botId, guildId) {
    const key = this._generateConfigKey(botId, guildId);
    return this.db.data.configs.findIndex(c => 
      this._generateConfigKey(c.botId, c.guildId) === key
    );
  }

  async getConfig(botId, guildId) {
    await this.ensureInitialized();

    const index = this._findConfigIndex(botId, guildId);
    
    if (index === -1) {
      return null;
    }

    return { ...this.db.data.configs[index] };
  }

  async getAllConfigs(botId = null) {
    await this.ensureInitialized();

    if (botId) {
      return this.db.data.configs.filter(c => c.botId === botId);
    }

    return [...this.db.data.configs];
  }

  async setConfig(botId, guildId, config) {
    await this.ensureInitialized();

    const fullConfig = {
      botId,
      guildId,
      version: 1,
      ...config,
      metadata: {
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...config.metadata
      }
    };

    if (this.validateOnWrite && schemas.botConfig) {
      const validation = validate(schemas.botConfig, fullConfig);
      
      if (!validation.valid) {
        throw new Error(`Validação falhou: ${JSON.stringify(validation.errors)}`);
      }
    }

    const index = this._findConfigIndex(botId, guildId);

    if (index !== -1) {
      const existingConfig = this.db.data.configs[index];
      fullConfig.version = (existingConfig.version || 1) + 1;
      fullConfig.metadata.createdAt = existingConfig.metadata?.createdAt || fullConfig.metadata.createdAt;
      
      this.db.data.configs[index] = fullConfig;
    } else {
      this.db.data.configs.push(fullConfig);
    }

    if (this.autoSave) {
      await this.db.write();
    }

    return { ...fullConfig };
  }

  async updateConfig(botId, guildId, updates) {
    await this.ensureInitialized();

    const existingConfig = await this.getConfig(botId, guildId);

    if (!existingConfig) {
      throw new Error(`Configuração não encontrada para botId: ${botId}, guildId: ${guildId}`);
    }

    const updatedConfig = {
      ...existingConfig,
      ...updates,
      botId,
      guildId,
      version: (existingConfig.version || 1) + 1,
      metadata: {
        ...existingConfig.metadata,
        ...updates.metadata,
        updatedAt: new Date().toISOString()
      }
    };

    if (this.validateOnWrite && schemas.botConfig) {
      const validation = validate(schemas.botConfig, updatedConfig);
      
      if (!validation.valid) {
        throw new Error(`Validação falhou: ${JSON.stringify(validation.errors)}`);
      }
    }

    const index = this._findConfigIndex(botId, guildId);
    this.db.data.configs[index] = updatedConfig;

    if (this.autoSave) {
      await this.db.write();
    }

    return { ...updatedConfig };
  }

  async deleteConfig(botId, guildId) {
    await this.ensureInitialized();

    const index = this._findConfigIndex(botId, guildId);

    if (index === -1) {
      return false;
    }

    const deletedConfig = this.db.data.configs.splice(index, 1)[0];

    if (this.autoSave) {
      await this.db.write();
    }

    return deletedConfig;
  }

  async configExists(botId, guildId) {
    await this.ensureInitialized();
    return this._findConfigIndex(botId, guildId) !== -1;
  }

  async getConfigVersion(botId, guildId) {
    const config = await this.getConfig(botId, guildId);
    return config ? config.version : null;
  }

  async save() {
    await this.ensureInitialized();
    await this.db.write();
  }

  async clearAllConfigs(botId = null) {
    await this.ensureInitialized();

    if (botId) {
      this.db.data.configs = this.db.data.configs.filter(c => c.botId !== botId);
    } else {
      this.db.data.configs = [];
    }

    if (this.autoSave) {
      await this.db.write();
    }
  }

  async searchConfigs(query = {}) {
    await this.ensureInitialized();

    return this.db.data.configs.filter(config => {
      return Object.entries(query).every(([key, value]) => {
        if (key.includes('.')) {
          const keys = key.split('.');
          let current = config;
          for (const k of keys) {
            if (current[k] === undefined) return false;
            current = current[k];
          }
          return current === value;
        }
        return config[key] === value;
      });
    });
  }
}

module.exports = { ConfigStorage };
