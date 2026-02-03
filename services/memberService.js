/**
 * Serviço de gerenciamento de membros
 * Responsável pelo registro e controle de membros no banco
 * Versão melhorada com operações otimizadas
 */

const config = require("../config");


class MemberService {
  constructor(database, logger) {
    this.database = database;
    this.logger = logger;
  }

  /**
   * Registra um novo membro no banco de dados
   * @param {GuildMember} member - Membro do Discord
   * @returns {Promise<boolean>} Sucesso da operação
   */
  async registerMember(member) {
    try {
      const memberData = {
        id: member.id,
        username: member.user.username,
        avatar_url: member.user.displayAvatarURL({ dynamic: true, size: 512 }),
        joined_at: new Date(),
      };

      // Verifica se o membro já existe
      const [existingMembers] = await this.database.query(
        "SELECT id FROM members WHERE id = ?",
        [member.id]
      );

      if (existingMembers.length > 0) {
        // Atualiza os dados do membro existente
        await this.database.query(
          "UPDATE members SET username = ?, avatar_url = ?, last_updated = CURRENT_TIMESTAMP WHERE id = ?",
          [memberData.username, memberData.avatar_url, member.id]
        );
        this.logger.info(`Dados do membro ${member.user.username} atualizados no banco`);
      } else {
        // Insere novo membro
        await this.database.query(
          "INSERT INTO members (id, username, avatar_url, joined_at) VALUES (?, ?, ?, ?)",
          [memberData.id, memberData.username, memberData.avatar_url, memberData.joined_at]
        );
        this.logger.info(`Novo membro ${member.user.username} registrado no banco`);
      }

      return true;
    } catch (error) {
      this.logger.error(`Erro ao registrar membro ${member.user.username}:`, error);
      return false;
    }
  }

  /**
   * Atribui a role de boas-vindas ao membro
   * @param {GuildMember} member - Membro do Discord
   * @returns {Promise<boolean>} Sucesso da operação
   */
  async assignWelcomeRole(member) {
    try {
      const roleId = config.welcomeRole;
      if (!roleId) {
        this.logger.warn("ID da role de boas-vindas não configurado");
        return false;
      }

      const role = member.guild.roles.cache.get(roleId);
      if (!role) {
        this.logger.error(`Role com ID ${roleId} não encontrada no servidor`);
        return false;
      }

      if (member.roles.cache.has(roleId)) {
        this.logger.debug(`Membro ${member.user.username} já possui a role de boas-vindas`);
        return true;
      }

      await member.roles.add(role);
      this.logger.info(`Role de boas-vindas atribuída a ${member.user.username}`);
      return true;
    } catch (error) {
      this.logger.error(`Erro ao atribuir role para ${member.user.username}:`, error);
      return false;
    }
  }

  /**
   * Obtém todos os membros registrados no banco
   * @returns {Promise<Array>} Lista de membros
   */
  async getAllMembers() {
    try {
      const [rows] = await this.database.query(
        "SELECT * FROM members ORDER BY joined_at DESC"
      );
      return rows;
    } catch (error) {
      this.logger.error("Erro ao obter membros do banco:", error);
      return [];
    }
  }

  /**
   * Obtém estatísticas dos membros
   * @returns {Promise<Object>} Estatísticas
   */
  async getMemberStats() {
    try {
      const [totalRows] = await this.database.query("SELECT COUNT(*) as total FROM members");
      const [welcomeSentRows] = await this.database.query("SELECT COUNT(*) as total FROM members WHERE welcomeSent = 1");
      const [dmSentRows] = await this.database.query("SELECT COUNT(*) as total FROM members WHERE dmSent = 1");
      
      return {
        total: totalRows[0].total,
        welcomeSent: welcomeSentRows[0].total,
        dmSent: dmSentRows[0].total,
      };
    } catch (error) {
      this.logger.error("Erro ao obter estatísticas dos membros:", error);
      return { total: 0, welcomeSent: 0, dmSent: 0 };
    }
  }

  /**
   * Atualiza o status de mensagem enviada para um membro
   * @param {string} memberId - ID do membro
   * @param {string} type - Tipo de mensagem ('welcome' ou 'dm')
   * @param {boolean} sent - Se foi enviada
   * @returns {Promise<boolean>} Sucesso da operação
   */
  async updateMessageStatus(memberId, type, sent = true) {
    try {
      const column = type === 'welcome' ? 'welcomeSent' : 'dmSent';
      await this.database.query(
        `UPDATE members SET ${column} = ?, last_updated = CURRENT_TIMESTAMP WHERE id = ?`,
        [sent ? 1 : 0, memberId]
      );
      return true;
    } catch (error) {
      this.logger.error(`Erro ao atualizar status ${type} para membro ${memberId}:`, error);
      return false;
    }
  }

  /**
   * Registra todos os membros do servidor - MELHORADO
   * @param {Guild} guild - Servidor do Discord
   * @returns {Promise<Object>} Resultado da operação
   */
  async registerAllMembers(guild) {
    try {
      // Busca todos os membros do servidor
      this.logger.info("Buscando todos os membros do servidor...");
      const allMembers = await guild.members.fetch();
      const nonBotMembers = allMembers.filter(member => !member.user.bot);
      
      let registered = 0;
      let updated = 0;
      let errors = 0;
      let rolesAssigned = 0;

      this.logger.info(`Iniciando registro de ${nonBotMembers.size} membros não-bots`);

      // Processa em lotes para melhor performance
      const batchSize = config.performance.batchSize || 25;
      const membersArray = Array.from(nonBotMembers.values());

      for (let i = 0; i < membersArray.length; i += batchSize) {
        const batch = membersArray.slice(i, Math.min(i + batchSize, membersArray.length));
        
        // Processa lote atual
        const batchPromises = batch.map(async (member) => {
          try {
            // Verifica se já existe no banco
            const [existingMembers] = await this.database.query(
              "SELECT id, username FROM members WHERE id = ?",
              [member.id]
            );

            const memberData = {
              id: member.id,
              username: member.user.username,
              avatar_url: member.user.displayAvatarURL({ dynamic: true, size: 512 }),
              joined_at: new Date(),
            };

            if (existingMembers.length > 0) {
              // Atualiza membro existente apenas se dados mudaram
              const existingMember = existingMembers[0];
              if (existingMember.username !== memberData.username) {
                await this.database.query(
                  "UPDATE members SET username = ?, avatar_url = ?, last_updated = CURRENT_TIMESTAMP WHERE id = ?",
                  [memberData.username, memberData.avatar_url, member.id]
                );
                updated++;
                this.logger.debug(`Membro ${member.user.username} atualizado (nome alterado)`);
              }
            } else {
              // Insere novo membro
              await this.database.query(
                "INSERT INTO members (id, username, avatar_url, joined_at) VALUES (?, ?, ?, ?)",
                [memberData.id, memberData.username, memberData.avatar_url, memberData.joined_at]
              );
              registered++;
              this.logger.debug(`Novo membro ${member.user.username} registrado`);
            }

            // Atribui role de boas-vindas
            const roleAssigned = await this.assignWelcomeRole(member);
            if (roleAssigned) {
              rolesAssigned++;
            }

            return { success: true, member: member.user.username };
          } catch (error) {
            this.logger.error(`Erro ao processar membro ${member.user.username}:`, error);
            errors++;
            return { success: false, member: member.user.username, error: error.message };
          }
        });

        // Aguarda conclusão do lote atual
        const batchResults = await Promise.allSettled(batchPromises);
        
        // Log do progresso
        const completed = i + batch.length;
        this.logger.info(`Progresso: ${completed}/${membersArray.length} membros processados`);

        // Pequeno delay entre lotes para evitar sobrecarga
        if (i + batchSize < membersArray.length) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }

      const result = {
        total: nonBotMembers.size,
        registered,
        updated,
        errors,
        rolesAssigned,
        successRate: nonBotMembers.size > 0 ? Math.round(((registered + updated) / nonBotMembers.size) * 100) : 0
      };

      this.logger.success(
        `Registro em massa concluído: ${registered} novos, ${updated} atualizados, ` +
        `${rolesAssigned} roles atribuídas, ${errors} erros de ${nonBotMembers.size} total`
      );

      return result;
    } catch (error) {
      this.logger.error("Erro no registro em massa de membros:", error);
      throw error;
    }
  }

  /**
   * Obtém membros com mensagens pendentes
   * @returns {Promise<Object>} Estatísticas de pendências
   */
  async getPendingMessages() {
    try {
      const [pendingWelcomes] = await this.database.query(
        "SELECT COUNT(*) as count FROM members WHERE welcomeSent = 0"
      );
      
      const [pendingDMs] = await this.database.query(
        "SELECT COUNT(*) as count FROM members WHERE dmSent = 0"
      );

      const [bothPending] = await this.database.query(
        "SELECT COUNT(*) as count FROM members WHERE welcomeSent = 0 AND dmSent = 0"
      );

      return {
        pendingWelcomes: pendingWelcomes[0].count,
        pendingDMs: pendingDMs[0].count,
        bothPending: bothPending[0].count
      };
    } catch (error) {
      this.logger.error("Erro ao obter estatísticas de mensagens pendentes:", error);
      return { pendingWelcomes: 0, pendingDMs: 0, bothPending: 0 };
    }
  }

  /**
   * Limpa registros órfãos (membros que saíram do servidor)
   * @param {Guild} guild - Servidor do Discord
   * @returns {Promise<number>} Número de registros removidos
   */
  async cleanupOrphanedRecords(guild) {
    try {
      // Busca todos os IDs no banco
      const [dbMembers] = await this.database.query("SELECT id FROM members");
      
      let removedCount = 0;
      const batchSize = 50;

      for (let i = 0; i < dbMembers.length; i += batchSize) {
        const batch = dbMembers.slice(i, Math.min(i + batchSize, dbMembers.length));
        
        for (const dbMember of batch) {
          try {
            // Verifica se o membro ainda está no servidor
            await guild.members.fetch(dbMember.id);
          } catch (error) {
            // Se não conseguir buscar, é porque não está mais no servidor
            if (error.code === 10007) { // Unknown Member
              await this.database.query("DELETE FROM members WHERE id = ?", [dbMember.id]);
              removedCount++;
              this.logger.debug(`Registro órfão removido: ${dbMember.id}`);
            }
          }
        }

        // Delay entre lotes
        if (i + batchSize < dbMembers.length) {
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }

      if (removedCount > 0) {
        this.logger.info(`Limpeza concluída: ${removedCount} registros órfãos removidos`);
      }

      return removedCount;
    } catch (error) {
      this.logger.error("Erro na limpeza de registros órfãos:", error);
      return 0;
    }
  }

  /**
   * Obtém informações detalhadas de um membro
   * @param {string} memberId - ID do membro
   * @returns {Promise<Object|null>} Informações do membro
   */
  async getMemberDetails(memberId) {
    try {
      const [memberRows] = await this.database.query(
        "SELECT * FROM members WHERE id = ?",
        [memberId]
      );

      if (memberRows.length === 0) {
        return null;
      }

      return memberRows[0];
    } catch (error) {
      this.logger.error(`Erro ao obter detalhes do membro ${memberId}:`, error);
      return null;
    }
  }

  /**
   * Força atualização dos dados de um membro específico
   * @param {GuildMember} member - Membro do Discord
   * @returns {Promise<boolean>} Sucesso da operação
   */
  async forceUpdateMember(member) {
    try {
      const memberData = {
        id: member.id,
        username: member.user.username,
        avatar_url: member.user.displayAvatarURL({ dynamic: true, size: 512 }),
      };

      await this.database.query(
        `UPDATE members SET 
         username = ?, 
         avatar_url = ?, 
         last_updated = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        [memberData.username, memberData.avatar_url, member.id]
      );

      this.logger.info(`Dados do membro ${member.user.username} atualizados forçadamente`);
      return true;
    } catch (error) {
      this.logger.error(`Erro ao atualizar forçadamente membro ${member.user.username}:`, error);
      return false;
    }
  }
}

module.exports = MemberService;
