/**
 * Serviço de mensagens - gerencia envio de boas-vindas e DMs
 * Inclui tratamento de erros e controle de mensagens duplicadas
 * Versão melhorada com comandos otimizados e templates configuráveis
 */

const config = require("../config");
const { 
  formatEmbed, 
  formatSuccessEmbed, 
  formatErrorEmbed, 
  formatInfoEmbed,
  ConfigStorage,
  renderTemplate 
} = require("../lib");
const defaultTemplates = require("../defaultTemplates");
const path = require("path");

const configStorage = new ConfigStorage({
  storagePath: path.join(__dirname, '..', 'data', 'config.json'),
  autoSave: true,
  validateOnWrite: false
});

class MessageService {
  constructor(client, database, logger) {
    this.client = client;
    this.database = database;
    this.logger = logger;
    this.memberService = null;
    this.configInitialized = false;
  }
  
  async ensureConfigInitialized() {
    if (!this.configInitialized) {
      await configStorage.init();
      this.configInitialized = true;
    }
  }

  /**
   * Define a referência do memberService
   * @param {MemberService} memberService - Instância do serviço de membros
   */
  setMemberService(memberService) {
    this.memberService = memberService;
  }

  /**
   * Envia mensagens de boas-vindas (canal + DM)
   * @param {GuildMember} member - Membro que entrou
   * @returns {Promise<Object>} Resultado do envio
   */
  async sendWelcomeMessages(member) {
    try {
      // Verifica se as mensagens já foram enviadas
      const [memberRecord] = await this.database.query(
        "SELECT welcomeSent, dmSent FROM members WHERE id = ?",
        [member.id]
      );

      const result = {
        welcomeSent: false,
        dmSent: false,
        alreadySent: false,
      };

      if (memberRecord.length > 0 && memberRecord[0].welcomeSent && memberRecord[0].dmSent) {
        result.alreadySent = true;
        result.welcomeSent = true;
        result.dmSent = true;
        return result;
      }

      // Envia mensagem no canal de boas-vindas
      if (!memberRecord.length || !memberRecord[0].welcomeSent) {
        result.welcomeSent = await this.sendWelcomeChannelMessage(member);
        if (result.welcomeSent && this.memberService) {
          await this.memberService.updateMessageStatus(member.id, 'welcome', true);
        }
      } else {
        result.welcomeSent = true;
      }

      // Envia DM para o membro
      if (!memberRecord.length || !memberRecord[0].dmSent) {
        result.dmSent = await this.sendWelcomeDM(member);
        if (result.dmSent && this.memberService) {
          await this.memberService.updateMessageStatus(member.id, 'dm', true);
        }
      } else {
        result.dmSent = true;
      }

      return result;
    } catch (error) {
      this.logger.error(`Erro ao enviar mensagens de boas-vindas para ${member.user.username}:`, error);
      return { welcomeSent: false, dmSent: false, alreadySent: false };
    }
  }

  /**
   * Envia mensagem de boas-vindas no canal configurado
   * @param {GuildMember} member - Membro que entrou
   * @returns {Promise<boolean>} Sucesso do envio
   */
  async sendWelcomeChannelMessage(member) {
    try {
      await this.ensureConfigInitialized();
      
      const guildConfig = await configStorage.getConfig('bot-recep', member.guild.id);
      
      let channelId = guildConfig?.channelId || config.welcomeChannel;
      if (!channelId) {
        this.logger.warn("Canal de boas-vindas não configurado");
        return false;
      }

      const channel = this.client.channels.cache.get(channelId);
      if (!channel) {
        this.logger.error(`Canal de boas-vindas (${channelId}) não encontrado`);
        return false;
      }

      const template = guildConfig?.templates?.welcomeChannelMessage || defaultTemplates.welcomeChannelMessage;

      const context = {
        user: member.user,
        member: member,
        guild: member.guild,
        mention: `<@${member.id}>`,
        memberCount: member.guild.memberCount
      };

      const messageContent = renderTemplate(template.content, context);

      const messageOptions = {
        content: messageContent,
      };

      if (template.imageUrl) {
        messageOptions.files = [template.imageUrl];
      }

      await channel.send(messageOptions);
      this.logger.info(`Mensagem de boas-vindas enviada para ${member.user.username} no canal`);
      return true;
    } catch (error) {
      this.logger.error(`Erro ao enviar mensagem de boas-vindas no canal para ${member.user.username}:`, error);
      return false;
    }
  }

  /**
   * Envia DM de boas-vindas para o membro
   * @param {GuildMember} member - Membro que entrou
   * @returns {Promise<boolean>} Sucesso do envio
   */
  async sendWelcomeDM(member) {
    try {
      if (member.user.bot) {
        this.logger.info(`Pulando DM para bot: ${member.user.username}`);
        return false;
      }

      await this.ensureConfigInitialized();
      
      const guildConfig = await configStorage.getConfig('bot-recep', member.guild.id);
      const template = guildConfig?.templates?.welcomeDM || defaultTemplates.welcomeDM;

      const context = {
        user: member.user,
        member: member,
        guild: member.guild,
        username: member.user.username,
        server: member.guild.name
      };

      const dmContent = renderTemplate(template.content, context);

      await member.send(dmContent);
      this.logger.info(`DM de boas-vindas enviada para ${member.user.username}`);
      return true;
    } catch (error) {
      if (error.code === 50007) {
        this.logger.warn(`Não foi possível enviar DM para ${member.user.username}: DMs bloqueadas`);
      } else {
        this.logger.error(`Erro ao enviar DM para ${member.user.username}:`, error);
      }
      return false;
    }
  }

  /**
   * Envia alerta de segurança para o canal configurado
   * @param {string} type - Tipo de alerta
   * @param {GuildMember} member - Membro relacionado
   * @param {Object} details - Detalhes adicionais
   */
  async sendSecurityAlert(type, member, details = {}) {
    try {
      const channelId = config.securityAlertChannel;
      if (!channelId) {
        return;
      }

      const channel = this.client.channels.cache.get(channelId);
      if (!channel) {
        return;
      }

      let alertMessage = `🔒 **Alerta de Segurança** - ${type}\n`;
      alertMessage += `👤 Membro: ${member.user.username} (${member.id})\n`;
      alertMessage += `⏰ Horário: ${new Date().toLocaleString('pt-BR')}\n`;

      if (details.motivo) {
        alertMessage += `📝 Motivo: ${details.motivo}\n`;
      }

      Object.entries(details).forEach(([key, value]) => {
        if (key !== 'motivo') {
          alertMessage += `• ${key}: ${value}\n`;
        }
      });

      await channel.send(alertMessage);
    } catch (error) {
      this.logger.error("Erro ao enviar alerta de segurança:", error);
    }
  }

  /**
   * Comando: !registrar-todos - MELHORADO
   * Registra todos os membros, envia boas-vindas e DMs com feedback em tempo real
   */
  async handleRegisterAllCommand(message) {
    try {
      // Mensagem inicial de status
      let statusMessage = await message.channel.send("🔄 **Iniciando comando !registrar-todos**\n⏳ Coletando informações dos membros do servidor...");
      
      // Busca todos os membros do servidor
      const allMembers = await message.guild.members.fetch();
      const nonBotMembers = allMembers.filter(member => !member.user.bot);
      const totalMembers = nonBotMembers.size;
      
      if (totalMembers === 0) {
        await statusMessage.edit("❌ Nenhum membro não-bot encontrado no servidor.");
        return;
      }

      this.logger.info(`Iniciando !registrar-todos para ${totalMembers} membros por ${message.author.username}`);

      // Contadores para estatísticas
      let processed = 0;
      let registered = 0;
      let updated = 0;
      let welcomesSent = 0;
      let dmsSent = 0;
      let errors = 0;
      
      // Atualiza status inicial
      await statusMessage.edit(
        `📊 **Comando !registrar-todos Iniciado**\n\n` +
        `👥 **Membros encontrados:** ${totalMembers}\n` +
        `🔄 **Status:** Iniciando processamento...\n` +
        `📈 **Progresso:** 0/${totalMembers} (0%)\n\n` +
        `⚙️ **Etapas:**\n` +
        `1️⃣ Registro no banco de dados\n` +
        `2️⃣ Atribuição de cargos\n` +
        `3️⃣ Envio de mensagens de boas-vindas\n` +
        `4️⃣ Envio de DMs personalizadas`
      );

      // Processa membros em lotes para melhor performance e feedback
      const batchSize = config.performance.batchSize || 10;
      const membersArray = Array.from(nonBotMembers.values());
      
      for (let i = 0; i < membersArray.length; i += batchSize) {
        const batch = membersArray.slice(i, Math.min(i + batchSize, membersArray.length));
        
        // Processa lote atual
        for (const member of batch) {
          try {
            // 1. Registra/atualiza no banco de dados
            const wasRegistered = await this.memberService.registerMember(member);
            if (wasRegistered) {
              // Verifica se é novo registro ou atualização
              const [existingRecord] = await this.database.query(
                "SELECT joined_at FROM members WHERE id = ? AND joined_at < DATE_SUB(NOW(), INTERVAL 1 MINUTE)",
                [member.id]
              );
              
              if (existingRecord.length > 0) {
                updated++;
              } else {
                registered++;
              }
            }

            // 2. Atribui cargo de boas-vindas
            await this.memberService.assignWelcomeRole(member);

            // 3. Envia mensagens de boas-vindas
            const messageResult = await this.sendWelcomeMessages(member);
            if (messageResult.welcomeSent && !messageResult.alreadySent) {
              welcomesSent++;
            }
            if (messageResult.dmSent && !messageResult.alreadySent) {
              dmsSent++;
            }

            processed++;

          } catch (memberError) {
            errors++;
            this.logger.error(`Erro ao processar membro ${member.user.username}:`, memberError);
          }
        }

        // Atualiza progresso a cada lote
        const progressPercent = Math.round((processed / totalMembers) * 100);
        const remainingMembers = totalMembers - processed;
        
        await statusMessage.edit(
          `📊 **Comando !registrar-todos em Andamento**\n\n` +
          `👥 **Total de membros:** ${totalMembers}\n` +
          `📈 **Progresso:** ${processed}/${totalMembers} (${progressPercent}%)\n` +
          `⏱️ **Restantes:** ${remainingMembers} membros\n\n` +
          `📋 **Estatísticas Atuais:**\n` +
          `✅ **Registros novos:** ${registered}\n` +
          `🔄 **Atualizações:** ${updated}\n` +
          `💬 **Boas-vindas enviadas:** ${welcomesSent}\n` +
          `📧 **DMs enviadas:** ${dmsSent}\n` +
          `❌ **Erros:** ${errors}\n\n` +
          `🔄 Processando próximo lote...`
        );

        // Pequeno delay entre lotes para evitar rate limits
        if (i + batchSize < membersArray.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      // Resultado final detalhado
      const successRate = totalMembers > 0 ? Math.round(((processed - errors) / totalMembers) * 100) : 0;
      const dmSuccessRate = processed > 0 ? Math.round((dmsSent / processed) * 100) : 0;
      
      await statusMessage.edit(
        `✅ **Comando !registrar-todos CONCLUÍDO**\n\n` +
        `📊 **Relatório Final:**\n` +
        `👥 **Total processados:** ${processed}/${totalMembers}\n` +
        `📈 **Taxa de sucesso:** ${successRate}%\n\n` +
        `💾 **Banco de Dados:**\n` +
        `🆕 **Novos registros:** ${registered}\n` +
        `🔄 **Atualizações:** ${updated}\n\n` +
        `📨 **Mensagens:**\n` +
        `💬 **Boas-vindas enviadas:** ${welcomesSent}\n` +
        `📧 **DMs enviadas:** ${dmsSent} (${dmSuccessRate}% taxa de sucesso)\n\n` +
        `❌ **Erros encontrados:** ${errors}\n\n` +
        `🎉 **Comando executado com sucesso!**\n` +
        `⏰ **Executado por:** ${message.author.username}\n` +
        `📅 **Data/Hora:** ${new Date().toLocaleString('pt-BR')}`
      );

      this.logger.success(
        `!registrar-todos concluído por ${message.author.username}. ` +
        `Processados: ${processed}/${totalMembers}, Registros: ${registered}, ` +
        `Atualizações: ${updated}, Boas-vindas: ${welcomesSent}, DMs: ${dmsSent}, Erros: ${errors}`
      );

    } catch (error) {
      this.logger.error(`Erro crítico no comando !registrar-todos:`, error);
      const errorEmbed = formatErrorEmbed(
        'Erro Crítico',
        'Ocorreu um erro durante a execução do comando !registrar-todos.\n\nVerifique os logs do sistema para mais detalhes.',
        { footer: 'Sistema de Recepção' }
      );
      message.channel.send({ embeds: [errorEmbed] });
    }
  }

  /**
   * Comando: !enviar-dm - MELHORADO
   * Envia DM para um membro específico com validação aprimorada
   */
  async handleSendDMCommand(message, targetMember) {
    try {
      // Validações iniciais aprimoradas
      if (!targetMember) {
        const errorEmbed = formatErrorEmbed(
          'Erro de Validação',
          'Membro não encontrado. Certifique-se de mencionar um usuário válido.\n\n**Exemplo de uso:** `!enviar-dm @usuario`'
        );
        await message.channel.send({ embeds: [errorEmbed] });
        return;
      }

      if (targetMember.user.bot) {
        const errorEmbed = formatErrorEmbed(
          'Operação Não Permitida',
          `Não é possível enviar DM para bots.\n\n👤 **Bot identificado:** ${targetMember.user.username}`
        );
        await message.channel.send({ embeds: [errorEmbed] });
        return;
      }

      if (targetMember.user.id === message.author.id) {
        const errorEmbed = formatErrorEmbed(
          'Operação Inválida',
          'Você não pode enviar DM para si mesmo através do bot.'
        );
        await message.channel.send({ embeds: [errorEmbed] });
        return;
      }

      // Verifica se o membro está no servidor
      if (!targetMember.guild || targetMember.guild.id !== message.guild.id) {
        const errorEmbed = formatErrorEmbed(
          'Membro Inválido',
          'O usuário mencionado não está neste servidor.'
        );
        await message.channel.send({ embeds: [errorEmbed] });
        return;
      }

      this.logger.info(`Comando !enviar-dm executado por ${message.author.username} para ${targetMember.user.username}`);

      // Mensagem de status inicial
      const statusMessage = await message.channel.send(
        `🔄 **Enviando DM**\n\n` +
        `👤 **Destinatário:** ${targetMember.user.username} (${targetMember.user.tag})\n` +
        `📧 **Status:** Preparando envio...\n` +
        `⏳ **Aguarde...** Processando requisição`
      );

      // Verifica se o membro está registrado no banco
      const [memberRecord] = await this.database.query(
        "SELECT id, username, dmSent FROM members WHERE id = ?",
        [targetMember.id]
      );

      // Registra o membro se não estiver no banco
      if (memberRecord.length === 0) {
        await statusMessage.edit(
          `🔄 **Enviando DM**\n\n` +
          `👤 **Destinatário:** ${targetMember.user.username}\n` +
          `📧 **Status:** Registrando membro no sistema...\n` +
          `⏳ **Aguarde...** Atualizando banco de dados`
        );
        
        await this.memberService.registerMember(targetMember);
        this.logger.info(`Membro ${targetMember.user.username} registrado automaticamente durante !enviar-dm`);
      }

      // Atualiza status para envio
      await statusMessage.edit(
        `🔄 **Enviando DM**\n\n` +
        `👤 **Destinatário:** ${targetMember.user.username}\n` +
        `📧 **Status:** Enviando mensagem direta...\n` +
        `⏳ **Aguarde...** Conectando com Discord`
      );

      // Tenta enviar a DM
      let dmSent = false;
      let dmError = null;

      try {
        await targetMember.send(config.privateMessage);
        dmSent = true;
        this.logger.info(`DM enviada com sucesso para ${targetMember.user.username} via comando por ${message.author.username}`);
      } catch (dmSendError) {
        dmError = dmSendError;
        this.logger.error(`Falha ao enviar DM para ${targetMember.user.username}:`, dmSendError);
      }

      // Atualiza status no banco de dados
      if (dmSent && this.memberService) {
        await this.memberService.updateMessageStatus(targetMember.id, 'dm', true);
      }

      // Resultado final detalhado
      if (dmSent) {
        await statusMessage.edit(
          `✅ **DM Enviada com Sucesso**\n\n` +
          `👤 **Destinatário:** ${targetMember.user.username} (${targetMember.user.tag})\n` +
          `📧 **Status:** Mensagem entregue com sucesso\n` +
          `📝 **Conteúdo:** Mensagem de boas-vindas padrão\n` +
          `✅ **Banco atualizado:** Status de DM marcado como enviado\n\n` +
          `⏰ **Enviado em:** ${new Date().toLocaleString('pt-BR')}\n` +
          `👨‍💼 **Executado por:** ${message.author.username}`
        );
      } else {
        // Determina o tipo de erro para feedback específico
        let errorMessage = "Erro desconhecido";
        let errorDetails = "";

        if (dmError) {
          switch (dmError.code) {
            case 50007:
              errorMessage = "DMs bloqueadas pelo usuário";
              errorDetails = "O usuário configurou sua conta para não receber mensagens diretas de membros do servidor.";
              break;
            case 50013:
              errorMessage = "Permissões insuficientes";
              errorDetails = "O bot não tem permissão para enviar mensagens diretas para este usuário.";
              break;
            case 40001:
              errorMessage = "Usuário não encontrado";
              errorDetails = "O usuário pode ter saído do servidor ou deletado a conta.";
              break;
            default:
              errorMessage = dmError.message || "Erro de comunicação";
              errorDetails = "Erro interno do Discord ou problema de conectividade.";
          }
        }

        await statusMessage.edit(
          `❌ **Falha no Envio da DM**\n\n` +
          `👤 **Destinatário:** ${targetMember.user.username} (${targetMember.user.tag})\n` +
          `📧 **Status:** Falha na entrega\n` +
          `❌ **Motivo:** ${errorMessage}\n` +
          `📝 **Detalhes:** ${errorDetails}\n\n` +
          `💡 **Sugestões:**\n` +
          `• O usuário pode abrir suas DMs nas configurações de privacidade\n` +
          `• Tente contactar o usuário através de canais públicos\n` +
          `• Verifique se o usuário ainda está no servidor\n\n` +
          `⏰ **Tentativa em:** ${new Date().toLocaleString('pt-BR')}\n` +
          `👨‍💼 **Executado por:** ${message.author.username}`
        );
      }

    } catch (error) {
      this.logger.error(`Erro no comando !enviar-dm:`, error);
      message.channel.send(
        `❌ **Erro no Comando !enviar-dm**\n\n` +
        `Ocorreu um erro inesperado durante a execução do comando.\n` +
        `📝 **Erro:** ${error.message}\n\n` +
        `🔧 Verifique os logs do sistema para mais detalhes.`
      );
    }
  }

  /**
   * Comando: !limpar-chat - MELHORADO
   * Limpa mensagens de boas-vindas do canal configurado com feedback detalhado
   */
  async handleClearWelcomeChannelCommand(message) {
    try {
      // Validações iniciais
      const channelId = config.welcomeChannel;
      if (!channelId) {
        await message.channel.send("❌ **Configuração Inválida**\n\nCanal de boas-vindas não configurado no sistema.\n\n🔧 **Ação necessária:** Configure WELCOME_CHANNEL_ID nas variáveis de ambiente.");
        return;
      }

      const welcomeChannel = this.client.channels.cache.get(channelId);
      if (!welcomeChannel) {
        await message.channel.send(`❌ **Canal Não Encontrado**\n\nO canal de boas-vindas configurado (ID: ${channelId}) não foi encontrado.\n\n🔧 **Possíveis causas:**\n• Canal foi deletado\n• Bot não tem acesso ao canal\n• ID incorreto na configuração`);
        return;
      }

      // Verifica permissões do bot no canal de destino
      const botPermissions = welcomeChannel.permissionsFor(this.client.user);
      if (!botPermissions.has('ManageMessages')) {
        await message.channel.send(`❌ **Permissões Insuficientes**\n\nO bot não tem permissão para gerenciar mensagens no canal ${welcomeChannel.name}.\n\n🔧 **Ação necessária:** Conceda a permissão "Gerenciar Mensagens" para o bot no canal de destino.`);
        return;
      }

      this.logger.info(`Comando !limpar-chat executado por ${message.author.username} no canal ${welcomeChannel.name}`);

      // Mensagem de confirmação interativa
      const confirmMessage = await message.channel.send(
        `⚠️ **Confirmação de Limpeza**\n\n` +
        `🗑️ **Canal alvo:** ${welcomeChannel.name} (${welcomeChannel.id})\n` +
        `📊 **Operação:** Remover mensagens de boas-vindas do bot\n` +
        `⚠️ **ATENÇÃO:** Esta ação é irreversível!\n\n` +
        `👨‍💼 **Solicitado por:** ${message.author.username}\n` +
        `⏰ **Data/Hora:** ${new Date().toLocaleString('pt-BR')}\n\n` +
        `🔄 **Iniciando limpeza em 5 segundos...**\n` +
        `❌ **Para cancelar, delete esta mensagem agora!**`
      );

      // Aguarda 5 segundos para possível cancelamento
      await new Promise(resolve => setTimeout(resolve, 5000));

      // Verifica se a mensagem de confirmação ainda existe (não foi deletada para cancelar)
      try {
        await confirmMessage.fetch();
      } catch {
        this.logger.info(`Limpeza cancelada por ${message.author.username} - mensagem de confirmação deletada`);
        return;
      }

      // Inicia o processo de limpeza
      await confirmMessage.edit(
        `🔄 **Limpeza em Andamento**\n\n` +
        `🗑️ **Canal:** ${welcomeChannel.name}\n` +
        `📊 **Status:** Analisando mensagens...\n` +
        `⏳ **Progresso:** Iniciando varredura\n\n` +
        `📈 **Estatísticas:**\n` +
        `• Mensagens analisadas: 0\n` +
        `• Mensagens removidas: 0\n` +
        `• Lotes processados: 0`
      );

      let totalAnalyzed = 0;
      let totalDeleted = 0;
      let batchCount = 0;
      let lastUpdateTime = Date.now();
      const maxBatches = 50; // Limite para evitar timeouts
      const updateInterval = 3000; // Atualiza status a cada 3 segundos

      try {
        while (batchCount < maxBatches) {
          // Busca lote de mensagens
          const messages = await welcomeChannel.messages.fetch({ limit: 100 });
          if (messages.size === 0) {
            this.logger.info("Não há mais mensagens para analisar");
            break;
          }

          totalAnalyzed += messages.size;

          // Filtra mensagens do bot de boas-vindas com critérios específicos
          const botMessages = messages.filter(msg => {
            // Verifica se é do bot atual
            if (msg.author.id === this.client.user.id) return true;
            
            // Verifica conteúdo característico de boas-vindas
            const content = msg.content.toLowerCase();
            const hasWelcomeKeywords = content.includes("bem-vindo") || 
                                     content.includes("💎🩸") ||
                                     content.includes("e os cria") ||
                                     content.includes("universo da tokyo");
            
            // Verifica se tem anexos de boas-vindas (imagens/gifs)
            const hasWelcomeAttachment = msg.attachments.size > 0 && 
                                       msg.attachments.some(att => 
                                         att.url.includes("discord_gif") || 
                                         att.name?.includes("welcome") ||
                                         att.name?.includes("tokyo")
                                       );

            return hasWelcomeKeywords || hasWelcomeAttachment;
          });

          if (botMessages.size === 0) {
            this.logger.info(`Lote ${batchCount + 1}: Nenhuma mensagem de boas-vindas encontrada`);
            break;
          }

          // Deleta mensagens em sub-lotes para evitar rate limits
          const subBatchSize = 10;
          const messagesArray = Array.from(botMessages.values());
          
          for (let i = 0; i < messagesArray.length; i += subBatchSize) {
            const subBatch = messagesArray.slice(i, Math.min(i + subBatchSize, messagesArray.length));
            
            for (const msg of subBatch) {
              try {
                await msg.delete();
                totalDeleted++;
                
                // Delay pequeno entre deletions para evitar rate limits
                await new Promise(resolve => setTimeout(resolve, 200));
              } catch (deleteError) {
                // Ignora erros comuns (mensagem já deletada, muito antiga, etc.)
                if (deleteError.code === 10008 || deleteError.code === 50034) {
                  this.logger.debug(`Mensagem ${msg.id} já deletada ou muito antiga`);
                } else {
                  this.logger.warn(`Erro ao deletar mensagem ${msg.id}:`, deleteError);
                }
              }
            }

            // Atualiza status periodicamente
            const now = Date.now();
            if (now - lastUpdateTime >= updateInterval) {
              const progressPercent = Math.min(Math.round((batchCount / maxBatches) * 100), 100);
              
              await confirmMessage.edit(
                `🔄 **Limpeza em Andamento**\n\n` +
                `🗑️ **Canal:** ${welcomeChannel.name}\n` +
                `📊 **Status:** Removendo mensagens...\n` +
                `⏳ **Progresso:** ${progressPercent}% (${batchCount}/${maxBatches} lotes)\n\n` +
                `📈 **Estatísticas Atuais:**\n` +
                `• Mensagens analisadas: ${totalAnalyzed}\n` +
                `• Mensagens removidas: ${totalDeleted}\n` +
                `• Lotes processados: ${batchCount + 1}\n\n` +
                `⚙️ **Performance:** ${(totalDeleted / ((now - (lastUpdateTime - updateInterval)) / 1000)).toFixed(1)} msgs/seg`
              );
              
              lastUpdateTime = now;
            }
          }

          batchCount++;
          
          // Delay entre lotes maiores
          await new Promise(resolve => setTimeout(resolve, 1000));
        }

      } catch (cleanError) {
        this.logger.error("Erro durante limpeza do canal:", cleanError);
        
        await confirmMessage.edit(
          `⚠️ **Limpeza Interrompida**\n\n` +
          `🗑️ **Canal:** ${welcomeChannel.name}\n` +
          `📊 **Status:** Erro durante processamento\n` +
          `❌ **Erro:** ${cleanError.message}\n\n` +
          `📈 **Progresso até o erro:**\n` +
          `• Mensagens analisadas: ${totalAnalyzed}\n` +
          `• Mensagens removidas: ${totalDeleted}\n` +
          `• Lotes processados: ${batchCount}\n\n` +
          `🔧 Verifique os logs para mais detalhes.`
        );
        return;
      }

      // Resultado final com estatísticas detalhadas
      const duration = Date.now() - (lastUpdateTime - updateInterval);
      const avgSpeed = duration > 0 ? (totalDeleted / (duration / 1000)).toFixed(2) : "N/A";
      const successRate = totalAnalyzed > 0 ? Math.round((totalDeleted / totalAnalyzed) * 100) : 0;

      await confirmMessage.edit(
        `✅ **Limpeza Concluída com Sucesso**\n\n` +
        `🗑️ **Canal limpo:** ${welcomeChannel.name}\n` +
        `📊 **Status:** Operação finalizada\n\n` +
        `📈 **Estatísticas Finais:**\n` +
        `• **Total analisado:** ${totalAnalyzed} mensagens\n` +
        `• **Total removido:** ${totalDeleted} mensagens\n` +
        `• **Lotes processados:** ${batchCount}\n` +
        `• **Taxa de remoção:** ${successRate}%\n` +
        `• **Velocidade média:** ${avgSpeed} msgs/seg\n\n` +
        `✅ **Canal de boas-vindas limpo com sucesso!**\n\n` +
        `⏰ **Concluído em:** ${new Date().toLocaleString('pt-BR')}\n` +
        `👨‍💼 **Executado por:** ${message.author.username}`
      );

      this.logger.success(
        `!limpar-chat concluído por ${message.author.username}. ` +
        `Canal: ${welcomeChannel.name}, Analisadas: ${totalAnalyzed}, ` +
        `Removidas: ${totalDeleted}, Lotes: ${batchCount}`
      );

    } catch (error) {
      this.logger.error(`Erro no comando !limpar-chat:`, error);
      message.channel.send(
        `❌ **Erro no Comando !limpar-chat**\n\n` +
        `Ocorreu um erro inesperado durante a limpeza do canal.\n` +
        `📝 **Erro:** ${error.message}\n\n` +
        `🔧 Verifique os logs do sistema e tente novamente.`
      );
    }
  }

  /**
   * Comando: !verifyWelcome
   * Verifica e reenvia mensagens de boas-vindas pendentes
   */
  async handleVerifyWelcomeCommand(message) {
    try {
      const statusMessage = await message.channel.send("🔄 Verificando mensagens de boas-vindas...");
      
      const [members] = await this.database.query(
        "SELECT * FROM members WHERE welcomeSent = 0 OR dmSent = 0"
      );
      
      if (members.length === 0) {
        await statusMessage.edit("✅ Todas as mensagens de boas-vindas estão atualizadas!");
        return;
      }
      
      let processed = 0;
      let welcomesSent = 0;
      let dmsSent = 0;
      
      for (const memberRecord of members) {
        try {
          const member = await message.guild.members.fetch(memberRecord.id);
          const result = await this.sendWelcomeMessages(member);
          
          if (result.welcomeSent) welcomesSent++;
          if (result.dmSent) dmsSent++;
          processed++;
          
          // Atualiza status a cada 10 membros processados
          if (processed % 10 === 0) {
            await statusMessage.edit(`🔄 Processando... ${processed}/${members.length} membros`);
          }
          
        } catch (error) {
          this.logger.error(`Erro ao processar membro ${memberRecord.username}:`, error);
        }
      }
      
      await statusMessage.edit(
        `✅ Verificação concluída!\n` +
        `• Membros processados: ${processed}/${members.length}\n` +
        `• Boas-vindas enviadas: ${welcomesSent}\n` +
        `• DMs enviadas: ${dmsSent}`
      );
      
    } catch (error) {
      this.logger.error(`Erro no comando !verifyWelcome:`, error);
      message.channel.send("❌ Erro ao verificar mensagens. Verifique os logs para mais detalhes.");
    }
  }

  /**
   * Comando: !resendWelcome
   * Reenvia mensagens para membros sem registro completo
   */
  async handleResendWelcomeCommand(message) {
    try {
      const statusMessage = await message.channel.send("🔄 Reenviando mensagens pendentes...");
      
      const [members] = await this.database.query(
        "SELECT * FROM members WHERE welcomeSent = 0 OR dmSent = 0"
      );
      
      if (members.length === 0) {
        await statusMessage.edit("✅ Não há mensagens pendentes para reenvio!");
        return;
      }
      
      let processed = 0;
      let welcomesSent = 0;
      let dmsSent = 0;
      
      for (const memberRecord of members) {
        try {
          const member = await message.guild.members.fetch(memberRecord.id);
          
          // Só reenvia o que não foi enviado
          if (!memberRecord.welcomeSent) {
            const welcomeSent = await this.sendWelcomeChannelMessage(member);
            if (welcomeSent) {
              welcomesSent++;
              await this.memberService.updateMessageStatus(member.id, 'welcome', true);
            }
          }
          
          if (!memberRecord.dmSent) {
            const dmSent = await this.sendWelcomeDM(member);
            if (dmSent) {
              dmsSent++;
              await this.memberService.updateMessageStatus(member.id, 'dm', true);
            }
          }
          
          processed++;
          
        } catch (error) {
          this.logger.error(`Erro ao reenviar para membro ${memberRecord.username}:`, error);
        }
      }
      
      await statusMessage.edit(
        `✅ Reenvio concluído!\n` +
        `• Membros processados: ${processed}\n` +
        `• Boas-vindas reenviadas: ${welcomesSent}\n` +
        `• DMs reenviadas: ${dmsSent}`
      );
      
    } catch (error) {
      this.logger.error(`Erro no comando !resendWelcome:`, error);
      message.channel.send("❌ Erro ao reenviar mensagens. Verifique os logs para mais detalhes.");
    }
  }

  /**
   * Comando: !status-recep
   * Exibe estatísticas dos membros registrados
   */
  async handleStatusReceptionCommand(message) {
    try {
      const stats = await this.memberService.getMemberStats();
      const [recentMembers] = await this.database.query(
        "SELECT username, joined_at, welcomeSent, dmSent FROM members ORDER BY joined_at DESC LIMIT 10"
      );
      
      let statusText = `📊 **Status da Recepção - E os Cria RP**\n\n`;
      statusText += `👥 **Estatísticas Gerais:**\n`;
      statusText += `• Total de membros: ${stats.total}\n`;
      statusText += `• Boas-vindas enviadas: ${stats.welcomeSent}\n`;
      statusText += `• DMs enviadas: ${stats.dmSent}\n`;
      statusText += `• Taxa de sucesso DM: ${stats.total > 0 ? ((stats.dmSent / stats.total) * 100).toFixed(1) : 0}%\n\n`;
      
      statusText += `📋 **Últimos 10 membros:**\n`;
      recentMembers.forEach((member, index) => {
        const welcomeStatus = member.welcomeSent ? "✅" : "❌";
        const dmStatus = member.dmSent ? "✅" : "❌";
        const joinDate = new Date(member.joined_at).toLocaleDateString('pt-BR');
        statusText += `${index + 1}. ${member.username} (${joinDate}) - Canal: ${welcomeStatus} DM: ${dmStatus}\n`;
      });
      
      message.channel.send(statusText);
      
    } catch (error) {
      this.logger.error(`Erro no comando !status-recep:`, error);
      message.channel.send("❌ Erro ao obter status. Verifique os logs para mais detalhes.");
    }
  }

  /**
   * Comando: !corrigirrecep
   * Corrige mensagens de boas-vindas no canal
   */
  async handleFixReceptionCommand(message) {
    try {
      const statusMessage = await message.channel.send("🔄 Corrigindo mensagens de recepção...");
      
      // Busca membros sem boas-vindas enviadas
      const [membersWithoutWelcome] = await this.database.query(
        "SELECT * FROM members WHERE welcomeSent = 0"
      );
      
      if (membersWithoutWelcome.length === 0) {
        await statusMessage.edit("✅ Todas as mensagens de recepção estão corretas!");
        return;
      }
      
      let corrected = 0;
      
      for (const memberRecord of membersWithoutWelcome) {
        try {
          const member = await message.guild.members.fetch(memberRecord.id);
          const welcomeSent = await this.sendWelcomeChannelMessage(member);
          
          if (welcomeSent) {
            await this.memberService.updateMessageStatus(member.id, 'welcome', true);
            corrected++;
          }
          
        } catch (error) {
          this.logger.error(`Erro ao corrigir recepção para ${memberRecord.username}:`, error);
        }
      }
      
      await statusMessage.edit(
        `✅ Correção concluída!\n` +
        `• Membros corrigidos: ${corrected}/${membersWithoutWelcome.length}\n` +
        `• Mensagens de boas-vindas enviadas: ${corrected}`
      );
      
    } catch (error) {
      this.logger.error(`Erro no comando !corrigirrecep:`, error);
      message.channel.send("❌ Erro ao corrigir recepção. Verifique os logs para mais detalhes.");
    }
  }

  /**
   * Comando: !desculpas
   * Envia mensagem de desculpas sobre o atraso do projeto e atribui cargo específico a todos os membros
   */
  async handleSendApologyDMsCommand(message) {
    try {
      // Verifica se o usuário tem permissão de administrador
      if (!message.member.permissions.has('ADMINISTRATOR')) {
        await message.channel.send("❌ **Acesso Negado**\n\nApenas administradores podem executar este comando.");
        return;
      }

      // ID do cargo que será atribuído a todos os membros
      const targetRoleId = "1377766540602118259";
      
      // Busca o cargo no servidor
      const targetRole = message.guild.roles.cache.get(targetRoleId);
      if (!targetRole) {
        await message.channel.send(`❌ **Erro de Configuração**\n\nCargo com ID ${targetRoleId} não encontrado no servidor.\n\nVerifique se o cargo existe e o bot tem permissões adequadas.`);
        return;
      }

      // Mensagem de confirmação
      const confirmMessage = await message.channel.send(
        `⚠️ **CONFIRMAÇÃO IMPORTANTE**\n\n` +
        `📢 **Operação:** Envio de mensagem de desculpas para TODOS os membros\n` +
        `👥 **Afetados:** Todos os membros do servidor\n` +
        `🎭 **Cargo a ser atribuído:** ${targetRole.name}\n` +
        `📊 **Total estimado:** ${message.guild.memberCount} membros\n\n` +
        `⚠️ **ATENÇÃO:** Esta é uma operação em massa!\n` +
        `⏰ **Tempo estimado:** 5-10 minutos\n\n` +
        `🔄 **Iniciando em 10 segundos...**\n` +
        `❌ **Para cancelar, delete esta mensagem agora!**`
      );

      // Aguarda 10 segundos para possível cancelamento
      await new Promise(resolve => setTimeout(resolve, 10000));

      // Verifica se a mensagem ainda existe
      try {
        await confirmMessage.fetch();
      } catch {
        this.logger.info(`Comando !desculpas cancelado por ${message.author.username}`);
        return;
      }

      // Busca todos os membros do servidor
      await message.guild.members.fetch();
      const allMembers = message.guild.members.cache.filter(member => !member.user.bot);
      
      this.logger.info(`Iniciando comando !desculpas para ${allMembers.size} membros. Executado por: ${message.author.username}`);

      await confirmMessage.edit(
        `🔄 **Operação em Andamento**\n\n` +
        `📧 **Status:** Enviando mensagens de desculpas\n` +
        `🎭 **Atribuindo cargo:** ${targetRole.name}\n` +
        `👥 **Total de membros:** ${allMembers.size}\n\n` +
        `📊 **Progresso:**\n` +
        `• Mensagens enviadas: 0\n` +
        `• Cargos atribuídos: 0\n` +
        `• Erros: 0\n` +
        `• Processados: 0/${allMembers.size}`
      );

      let messagesSent = 0;
      let rolesAssigned = 0;
      let errors = 0;
      let processed = 0;

      // Mensagem de desculpas
      const apologyMessage = 
        `🌟 **E OS CRIA ROLEPLAY - COMUNICADO OFICIAL** 🌟\n\n` +
        `🙏 **Pedimos sinceras desculpas pelo atraso do nosso projeto!**\n\n` +
        `😔 **O que aconteceu:**\n` +
        `Infelizmente, devido à má administração de alguns sócios do Thug, o projeto E os Cria quase foi encerrado. Passamos por momentos difíceis, mas não desistimos!\n\n` +
        `🚀 **GRANDES NOVIDADES:**\n` +
        `🗓️ **DATA DE LANÇAMENTO:** 10/06/2025\n` +
        `🏙️ **A cidade será oficialmente lançada!**\n\n` +
        `🔥 **O que esperar:**\n` +
        `• Sistema de roleplay revolucionário\n` +
        `• Economia realista e balanceada\n` +
        `• Facções e organizações exclusivas\n` +
        `• Eventos constantes e premiações\n` +
        `• Staff dedicado e experiente\n\n` +
        `💎 **Você faz parte da nossa história!**\n` +
        `Obrigado por ter permanecido conosco durante este período. Sua paciência e lealdade serão recompensadas!\n\n` +
        `🎯 **Fique ligado nos canais oficiais para mais novidades!**\n\n` +
        `Com gratidão,\n` +
        `**Equipe E os Cria Roleplay** 🇯🇵`;

      // Processa membros em lotes para evitar rate limiting
      const memberArray = Array.from(allMembers.values());
      const batchSize = 5;
      
      for (let i = 0; i < memberArray.length; i += batchSize) {
        const batch = memberArray.slice(i, i + batchSize);
        
        await Promise.all(batch.map(async (member) => {
          try {
            // Envia DM
            try {
              await member.send(apologyMessage);
              messagesSent++;
              this.logger.debug(`DM de desculpas enviada para ${member.user.username}`);
            } catch (dmError) {
              this.logger.warn(`Não foi possível enviar DM para ${member.user.username}:`, dmError.message);
            }

            // Atribui cargo
            try {
              if (!member.roles.cache.has(targetRoleId)) {
                await member.roles.add(targetRole);
                rolesAssigned++;
                this.logger.debug(`Cargo ${targetRole.name} atribuído a ${member.user.username}`);
              }
            } catch (roleError) {
              this.logger.warn(`Erro ao atribuir cargo para ${member.user.username}:`, roleError.message);
              errors++;
            }

          } catch (error) {
            this.logger.error(`Erro ao processar membro ${member.user.username}:`, error);
            errors++;
          }
          
          processed++;
        }));

        // Atualiza status a cada lote
        if (i % (batchSize * 4) === 0 || i + batchSize >= memberArray.length) {
          const progressPercent = Math.round((processed / memberArray.length) * 100);
          
          await confirmMessage.edit(
            `🔄 **Operação em Andamento**\n\n` +
            `📧 **Status:** Enviando mensagens de desculpas\n` +
            `🎭 **Atribuindo cargo:** ${targetRole.name}\n` +
            `👥 **Total de membros:** ${allMembers.size}\n` +
            `📈 **Progresso:** ${progressPercent}%\n\n` +
            `📊 **Estatísticas Atuais:**\n` +
            `• **Mensagens enviadas:** ${messagesSent}\n` +
            `• **Cargos atribuídos:** ${rolesAssigned}\n` +
            `• **Erros:** ${errors}\n` +
            `• **Processados:** ${processed}/${memberArray.length}\n\n` +
            `⏳ **Aguarde a conclusão...**`
          );
        }

        // Pausa entre lotes para evitar rate limiting
        if (i + batchSize < memberArray.length) {
          await new Promise(resolve => setTimeout(resolve, 2000));
        }
      }

      // Resultado final
      const successRate = processed > 0 ? Math.round((messagesSent / processed) * 100) : 0;
      const roleSuccessRate = processed > 0 ? Math.round((rolesAssigned / processed) * 100) : 0;

      await confirmMessage.edit(
        `✅ **OPERAÇÃO CONCLUÍDA COM SUCESSO**\n\n` +
        `📧 **Mensagens de desculpas enviadas!**\n` +
        `🎭 **Cargo ${targetRole.name} atribuído!**\n\n` +
        `📊 **Estatísticas Finais:**\n` +
        `• **Total processado:** ${processed} membros\n` +
        `• **DMs enviadas:** ${messagesSent} (${successRate}% sucesso)\n` +
        `• **Cargos atribuídos:** ${rolesAssigned} (${roleSuccessRate}% sucesso)\n` +
        `• **Erros encontrados:** ${errors}\n\n` +
        `🌟 **Todos os membros foram notificados sobre o lançamento em 10/06/2025!**\n\n` +
        `⏰ **Concluído em:** ${new Date().toLocaleString('pt-BR')}\n` +
        `👨‍💼 **Executado por:** ${message.author.username}`
      );

      this.logger.success(
        `Comando !desculpas concluído por ${message.author.username}. ` +
        `Processados: ${processed}, DMs: ${messagesSent}, Cargos: ${rolesAssigned}, Erros: ${errors}`
      );

    } catch (error) {
      this.logger.error(`Erro crítico no comando !desculpas:`, error);
      message.channel.send(
        `❌ **Erro Crítico**\n\n` +
        `Ocorreu um erro inesperado durante a execução do comando.\n` +
        `📝 **Erro:** ${error.message}\n\n` +
        `🔧 Verifique os logs do sistema para mais detalhes.`
      );
    }
  }
}

module.exports = MessageService;
