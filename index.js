/**
 * E os Cria Roleplay Discord Bot
 * Bot de boas-vindas com rastreamento de banco de dados MySQL
 * Otimizado para alta performance com comandos slash configuráveis
 */

const { Client, GatewayIntentBits, Partials, Collection, REST, Routes } = require("discord.js");
const config = require("./config");
const { createLogger, createMySQLPool, RateLimiter, ConfigStorage } = require("./lib");
const MemberService = require("./services/memberService");
const MessageService = require("./services/messageService");
const setupCommand = require("./commands/setup");
const path = require("path");

const logger = createLogger({ 
  serviceName: 'bot-recep',
  logsDir: require('path').join(__dirname, 'logs'),
  level: config.logging.level
});

const configStorage = new ConfigStorage({
  storagePath: path.join(__dirname, 'data', 'config.json'),
  autoSave: true,
  validateOnWrite: false
});

// Inicializa o client com intents necessários e parciais para DMs
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel]
});

client.commands = new Collection();
client.logger = logger;

// Inicializa o pool de banco de dados
const database = createMySQLPool(config.database, logger);

// Inicializa serviços
const memberService = new MemberService(database, logger);
const messageService = new MessageService(client, database, logger);
const rateLimiter = new RateLimiter(5, 10000);

// Tratamento global de erros
process.on("unhandledRejection", (error) => {
  logger.error("Rejeição de promessa não tratada:", error);
});

process.on("uncaughtException", (error) => {
  logger.error("Exceção não capturada:", error);
});

// Configura inicialização assíncrona antes dos eventos
async function initialize() {
  try {
    // Testa a conexão do banco de dados
    const healthCheck = await database.healthCheck();
    if (!healthCheck.healthy) {
      throw new Error('Database health check failed');
    }
    logger.info('Conexão com banco de dados estabelecida com sucesso');
    
    // Define referência do memberService no messageService
    messageService.setMemberService(memberService);
    
    // Configura eventos após a inicialização
    setupEventListeners();
    
    // Login do bot só depois da inicialização completa
    return client.login(config.token);
  } catch (error) {
    logger.error("Falha na inicialização:", error);
    process.exit(1);
  }
}

// Registra comandos slash
async function registerCommands() {
  try {
    client.commands.set(setupCommand.data.name, setupCommand);
    
    const commands = [setupCommand.data.toJSON()];
    
    const rest = new REST({ version: '10' }).setToken(config.token);
    
    logger.info('Registrando comandos slash...');
    
    if (!client.guilds.cache.size) {
      logger.warn('Nenhuma guild encontrada para registrar comandos');
      return;
    }
    
    const guilds = client.guilds.cache;
    for (const guild of guilds.values()) {
      await rest.put(
        Routes.applicationGuildCommands(client.user.id, guild.id),
        { body: commands }
      );
      logger.info(`Comandos registrados no servidor: ${guild.name}`);
    }
    
    logger.info('Comandos slash registrados com sucesso!');
  } catch (error) {
    logger.error('Erro ao registrar comandos slash:', error);
  }
}

// Configura todos os event listeners
function setupEventListeners() {
  // Evento: Bot está pronto
  client.once("ready", async () => {
    logger.info(`Bot está online como ${client.user.tag}`);
    
    // PRIMEIRO: inicializar ConfigStorage
    await configStorage.init();
    logger.info('ConfigStorage inicializado com sucesso');
    
    // DEPOIS: registrar comandos slash
    await registerCommands();
  });

  // Evento: novo membro entra
  client.on("guildMemberAdd", async (member) => {
    try {
      // Aplica rate limiting crítico para evitar múltiplos processamentos do mesmo membro
      const rateLimitKey = `member-${member.id}`;
      
      // Se este membro foi processado recentemente, ignoramos
      const rateLimitStatus = rateLimiter.isRateLimited(rateLimitKey);
      if (rateLimitStatus.limited) {
        logger.warn(`Processamento duplicado do membro ${member.user.username}. Ignorando.`);
        
        // Envia alerta de segurança sobre possível tentativa de reentrada rápida
        await messageService.sendSecurityAlert('REENTRY', member, {
          motivo: "Processamento duplicado em curto período de tempo",
          intervaloDeTempo: `${config.performance.retryDelay}ms`
        });
        
        return;
      }
      
      // IMPORTANTE: Garantir que o cargo seja atribuído imediatamente, mesmo antes da verificação
      const roleId = config.welcomeRole;
      if (roleId) {
        try {
          // Tenta buscar o cargo
          const role = member.guild.roles.cache.get(roleId);
          if (role) {
            // Atribui o cargo imediatamente
            await member.roles.add(role);
            logger.info(`Cargo atribuído imediatamente a ${member.user.username} (${member.id})`);
          } else {
            logger.error(`Cargo com ID ${roleId} não encontrado no servidor`);
          }
        } catch (roleError) {
          logger.error(`Erro ao atribuir cargo imediato para ${member.user.username}:`, roleError);
        }
      }
      
      // Verifica se o membro já existe com mensagens completas
      const [memberRecords] = await database.query(
        "SELECT * FROM members WHERE id = ? AND welcomeSent = TRUE AND dmSent = TRUE",
        [member.id]
      );
      
      // Se o membro já existe e já recebeu todas as mensagens, não processamos novamente
      if (memberRecords.length > 0) {
        logger.info(`Membro ${member.user.username} já foi processado anteriormente. Ignorando.`);
        
        // Envia alerta de segurança para o canal designado
        await messageService.sendSecurityAlert('DATABASE_RECORD', member, {
          motivo: "Membro já existente tentando entrar novamente",
          dataRegistroAnterior: memberRecords[0].joined_at,
          diasDesdeRegistro: Math.floor((Date.now() - new Date(memberRecords[0].joined_at).getTime()) / (1000 * 60 * 60 * 24))
        });
        
        return;
      }
      
      logger.info(`Iniciando processamento do novo membro ${member.user.username} (${member.id})`);
      
      // Registra ou atualiza o membro no banco de dados (não insere duplicado)
      const registerResult = await memberService.registerMember(member);
      
      // Só continua se o registro foi bem-sucedido
      if (registerResult) {
        // Atribui a role de boas-vindas (novamente para garantir)
        await memberService.assignWelcomeRole(member);
        
        // Envia as mensagens de boas-vindas e DM (com verificação interna)
        const messageResult = await messageService.sendWelcomeMessages(member);
        
        // Registra se foi processado com sucesso
        if (messageResult.alreadySent) {
          logger.info(`Mensagens para ${member.user.username} já haviam sido enviadas anteriormente.`);
          
          // Envia alerta de segurança para tentativa de mensagens duplicadas
          await messageService.sendSecurityAlert('DUPLICATE_MESSAGES', member, {
            motivo: "Tentativa de envio de mensagens duplicadas",
            statusAnterior: {
              welcomeSent: messageResult.welcomeSent,
              dmSent: messageResult.dmSent
            }
          });
        } else {
          logger.info(`Processamento completo do membro ${member.user.username}. Canal: ${messageResult.welcomeSent ? "✓" : "✗"}, DM: ${messageResult.dmSent ? "✓" : "✗"}`);
        }
      }
    } catch (error) {
      logger.error(`Erro ao processar novo membro ${member.user.username}:`, error);
    }
  });
  
  // Comandos do bot - Com verificação de permissões aprimorada
  client.on("messageCreate", async (message) => {
    try {
      // Ignora mensagens de bots
      if (message.author.bot) return;
      
      // Verifica se a mensagem é de um servidor (não DM)
      if (!message.guild) return;
      
      // Verifica se o membro existe antes de verificar permissões
      if (!message.member) {
        // Tenta buscar o membro se não estiver no cache
        try {
          // Aguarda a fetch do membro
          message.member = await message.guild.members.fetch(message.author.id);
        } catch (error) {
          logger.error(`Não foi possível obter o membro para a mensagem de ${message.author.tag}:`, error);
          return; // Sai da função pois não podemos verificar permissões
        }
      }

      // Agora é seguro verificar permissões, com verificação extra de segurança
      if (!message.member || !message.member.permissions || !message.member.permissions.has("Administrator")) {
        return;
      }

      // Aplica rate limiting aos comandos
      const commandRateLimit = rateLimiter.isRateLimited(`command-${message.author.id}`);
      if (commandRateLimit.limited) {
        const retryAfterSeconds = Math.ceil(commandRateLimit.retryAfter / 1000);
        message.channel.send(`⚠️ Você está enviando comandos muito rapidamente. Aguarde ${retryAfterSeconds} segundos.`).catch(err => {
          logger.error("Erro ao enviar mensagem de rate limit:", err);
        });
        return;
      }

      // !verifyWelcome: varre todos os membros e reenvia as mensagens para os que não estão atualizados
      if (message.content.startsWith("!verifyWelcome")) {
        await messageService.handleVerifyWelcomeCommand(message);
      }
      
      // !resendWelcome: reenvia mensagens para os membros que não receberam
      else if (message.content.startsWith("!resendWelcome")) {
        await messageService.handleResendWelcomeCommand(message);
      }
      
      // !status-recep: exibe lista de membros registrados
      else if (message.content.startsWith("!status-recep")) {
        await messageService.handleStatusReceptionCommand(message);
      }
      
      // !corrigirrecep: corrige as mensagens de boas-vindas no canal
      else if (message.content.startsWith("!corrigirrecep")) {
        await messageService.handleFixReceptionCommand(message);
      }
      
      // !registrar-todos: registra todos os membros no banco de dados
      else if (message.content.startsWith("!registrar-todos")) {
        await messageService.handleRegisterAllCommand(message);
      }
      
      // !enviar-dm: envia DM para um membro específico
      else if (message.content.startsWith("!enviar-dm")) {
        const args = message.content.split(" ");
        if (args.length < 2) {
          message.channel.send("❌ Por favor, mencione o membro que receberá a DM. Exemplo: `!enviar-dm @usuario`");
          return;
        }
        const targetMember = message.mentions.members.first();
        if (!targetMember) {
          message.channel.send("❌ Membro não encontrado. Por favor, mencione um membro válido.");
          return;
        }
        await messageService.handleSendDMCommand(message, targetMember);
      }
      
      // !limpar-chat: limpa as mensagens de boas-vindas no canal configurado
      else if (message.content.startsWith("!limpar-chat")) {
        await messageService.handleClearWelcomeChannelCommand(message);
      }
      
      // !desculpas: envia mensagem de desculpas e atribui cargo específico a todos os membros
      else if (message.content.startsWith("!desculpas")) {
        await messageService.handleSendApologyDMsCommand(message);
      }
    } catch (error) {
      logger.error(`Erro ao processar comando de ${message.author.tag}:`, error);
      message.channel.send("❌ Ocorreu um erro ao processar seu comando. Por favor, tente novamente mais tarde.").catch(() => {});
    }
  });
  
  // Evento: Interações (comandos slash e modais)
  client.on("interactionCreate", async (interaction) => {
    try {
      // Handle slash commands
      if (interaction.isChatInputCommand()) {
        const command = client.commands.get(interaction.commandName);
        
        if (!command) {
          logger.warn(`Comando não encontrado: ${interaction.commandName}`);
          return;
        }
        
        try {
          await command.execute(interaction, client);
        } catch (error) {
          logger.error(`Erro ao executar comando ${interaction.commandName}:`, error);
          
          const errorMessage = {
            content: '❌ Houve um erro ao executar este comando!',
            ephemeral: true
          };
          
          if (interaction.replied || interaction.deferred) {
            await interaction.editReply(errorMessage);
          } else {
            await interaction.reply(errorMessage);
          }
        }
      }
      
      // Handle modal submissions
      else if (interaction.isModalSubmit()) {
        if (interaction.customId === 'setup_messages_modal') {
          await handleMessagesModalSubmit(interaction);
        }
      }
    } catch (error) {
      logger.error('Erro ao processar interação:', error);
    }
  });
}

// Handler para o modal de configuração de mensagens
async function handleMessagesModalSubmit(interaction) {
  try {
    const welcomeMessage = interaction.fields.getTextInputValue('welcome_message');
    const dmMessage = interaction.fields.getTextInputValue('dm_message');
    const imageUrl = interaction.fields.getTextInputValue('image_url');
    
    await configStorage.init();
    
    let config = await configStorage.getConfig('bot-recep', interaction.guild.id);
    
    if (!config) {
      await interaction.reply({
        content: '❌ Execute primeiro `/setup run` para configurar o sistema.',
        ephemeral: true
      });
      return;
    }
    
    config.templates = {
      welcomeChannelMessage: {
        content: welcomeMessage,
        imageUrl: imageUrl || null
      },
      welcomeDM: {
        content: dmMessage
      }
    };
    
    await configStorage.setConfig('bot-recep', interaction.guild.id, config);
    
    logger.info(`Mensagens configuradas para servidor ${interaction.guild.name} por ${interaction.user.tag}`);
    
    const { formatSuccessEmbed } = require("./lib");
    const successEmbed = formatSuccessEmbed(
      'Mensagens Configuradas!',
      '✅ As mensagens de boas-vindas foram atualizadas com sucesso!\n\n' +
      '💡 **Dica:** Use as variáveis: `{mention}`, `{username}`, `{server}`, `{memberCount}`, `{tag}`, `{id}`\n\n' +
      '🔄 As novas mensagens serão usadas para os próximos membros que entrarem.'
    );
    
    await interaction.reply({
      embeds: [successEmbed],
      ephemeral: true
    });
  } catch (error) {
    logger.error('Erro ao processar modal de mensagens:', error);
    await interaction.reply({
      content: '❌ Erro ao salvar configurações. Tente novamente.',
      ephemeral: true
    });
  }
}

// Inicia o bot com a sequência correta de inicialização
initialize()
  .then(() => logger.info("Bot autenticado com sucesso"))
  .catch(error => {
    logger.error("Falha ao inicializar o bot:", error);
    process.exit(1);
  });

// Tratamento para encerramento gracioso
process.on('SIGINT', async () => {
  logger.info('Encerrando o bot...');
  await database.end();
  client.destroy();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  logger.info('Recebido sinal de término, desligando...');
  await database.end();
  client.destroy();
  process.exit(0);
});
