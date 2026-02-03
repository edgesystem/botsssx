/**
 * Comando /setup para bot-recep - Sistema de boas-vindas configurável
 * 
 * USO:
 * 
 * 1. CONFIGURAÇÃO INICIAL:
 *    /setup run
 *    - Cria automaticamente categoria e canal de boas-vindas
 *    - Salva configuração padrão no sistema
 *    - Opções personalizáveis: emoji, nome-categoria, nome-canal
 * 
 * 2. PERSONALIZAR MENSAGENS:
 *    /setup messages
 *    - Abre modal para configurar mensagens de boas-vindas
 *    - Suporta variáveis: {mention}, {username}, {server}, {memberCount}, {tag}, {id}
 *    - Permite definir URL de imagem para mensagem do canal
 * 
 * EXEMPLO DE FLUXO:
 *    1. Execute: /setup run emoji:👋 nome-categoria:Recepção
 *    2. Execute: /setup messages
 *    3. Configure as mensagens com as variáveis desejadas
 *    4. Pronto! Novos membros receberão as mensagens personalizadas
 * 
 * PERMISSÕES:
 *    - Apenas administradores podem executar este comando
 * 
 * PERSISTÊNCIA:
 *    - Configurações salvas em: bot-recep/data/config.json
 *    - Formato: ConfigStorage (lowdb)
 */

const { 
  SlashCommandBuilder, 
  PermissionFlagsBits, 
  ChannelType,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder
} = require('discord.js');
const { 
  formatSuccessEmbed, 
  formatErrorEmbed,
  createCategory,
  createChannel,
  ConfigStorage
} = require('../lib');
const defaultTemplates = require('../defaultTemplates');
const path = require('path');

const configStorage = new ConfigStorage({
  storagePath: path.join(__dirname, '..', 'data', 'config.json'),
  autoSave: true,
  validateOnWrite: false
});

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Configurações do sistema de boas-vindas')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(subcommand =>
      subcommand
        .setName('run')
        .setDescription('Cria automaticamente categoria e canal de boas-vindas')
        .addStringOption(option =>
          option
            .setName('emoji')
            .setDescription('Emoji para a categoria (opcional)')
            .setRequired(false)
        )
        .addStringOption(option =>
          option
            .setName('nome-categoria')
            .setDescription('Nome da categoria (padrão: Recepção)')
            .setRequired(false)
        )
        .addStringOption(option =>
          option
            .setName('nome-canal')
            .setDescription('Nome do canal (padrão: boas-vindas)')
            .setRequired(false)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('messages')
        .setDescription('Configura as mensagens de boas-vindas')
    ),

  async execute(interaction, client) {
    const logger = client.logger;
    const { options, guild, user } = interaction;

    await configStorage.init();

    try {
      const subcommand = options.getSubcommand();

      if (subcommand === 'run') {
        return await this.handleRunSetup(interaction, guild, logger, options);
      } else if (subcommand === 'messages') {
        return await this.handleMessagesSetup(interaction, guild, logger);
      }
    } catch (error) {
      logger.error('Erro ao executar comando setup', {
        error: error.message,
        stack: error.stack,
        userId: user.id,
        guildId: guild.id
      });

      const errorEmbed = formatErrorEmbed(
        'Erro',
        `Ocorreu um erro ao executar o setup: ${error.message}`
      );

      if (interaction.deferred || interaction.replied) {
        return await interaction.editReply({ embeds: [errorEmbed] });
      }
      
      return await interaction.reply({
        embeds: [errorEmbed],
        ephemeral: true
      });
    }
  },

  async handleRunSetup(interaction, guild, logger, options) {
    await interaction.deferReply({ ephemeral: true });

    const emoji = options.getString('emoji') || defaultTemplates.category.emoji;
    const categoryName = options.getString('nome-categoria') || defaultTemplates.category.name;
    const channelName = options.getString('nome-canal') || defaultTemplates.channel.name;

    logger.info('Executando setup run', {
      guildId: guild.id,
      emoji,
      categoryName,
      channelName
    });

    const category = await createCategory(guild, `${emoji} ${categoryName}`, {
      position: 0,
      permissionOverwrites: [
        {
          id: guild.id,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory],
          deny: [PermissionFlagsBits.SendMessages]
        }
      ]
    });

    logger.info('Categoria criada', {
      categoryId: category.id,
      categoryName: category.name
    });

    const channel = await createChannel(guild, channelName, {
      type: ChannelType.GuildText,
      topic: defaultTemplates.channel.topic,
      parent: category.id,
      permissionOverwrites: [
        {
          id: guild.id,
          allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory],
          deny: [PermissionFlagsBits.SendMessages]
        }
      ]
    });

    logger.info('Canal criado', {
      channelId: channel.id,
      channelName: channel.name
    });

    const config = {
      categoryId: category.id,
      channelId: channel.id,
      categoryName: categoryName,
      channelName: channelName,
      setupAt: new Date().toISOString(),
      templates: {
        welcomeChannelMessage: defaultTemplates.welcomeChannelMessage,
        welcomeDM: defaultTemplates.welcomeDM
      }
    };

    await configStorage.setConfig('bot-recep', guild.id, config);
    logger.info('Configuração salva', { guildId: guild.id });

    const successEmbed = formatSuccessEmbed(
      '✅ Setup Concluído!',
      `**Categoria:** ${emoji} ${categoryName}\n` +
      `**Canal:** #${channelName}\n\n` +
      `🎉 Sistema de boas-vindas configurado com sucesso!\n\n` +
      `📝 **Próximo passo:** Use \`/setup messages\` para personalizar as mensagens de boas-vindas.`
    );

    return await interaction.editReply({ embeds: [successEmbed] });
  },

  async handleMessagesSetup(interaction, guild, logger) {
    const config = await configStorage.getConfig('bot-recep', guild.id);
    
    if (!config) {
      const errorEmbed = formatErrorEmbed(
        'Configuração não encontrada',
        'Execute primeiro `/setup run` para configurar o sistema de boas-vindas.'
      );
      return await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
    }

    const modal = new ModalBuilder()
      .setCustomId('setup_messages_modal')
      .setTitle('Configurar Mensagens de Boas-Vindas');

    const welcomeMessageInput = new TextInputBuilder()
      .setCustomId('welcome_message')
      .setLabel('Mensagem no Canal de Boas-Vindas')
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder('Use: {mention}, {username}, {server}, {memberCount}, {tag}, {id}')
      .setValue(config.templates?.welcomeChannelMessage?.content || defaultTemplates.welcomeChannelMessage.content)
      .setRequired(true)
      .setMaxLength(2000);

    const dmMessageInput = new TextInputBuilder()
      .setCustomId('dm_message')
      .setLabel('Mensagem DM')
      .setStyle(TextInputStyle.Paragraph)
      .setPlaceholder('Use: {mention}, {username}, {server}, {memberCount}, {tag}, {id}')
      .setValue(config.templates?.welcomeDM?.content || defaultTemplates.welcomeDM.content)
      .setRequired(true)
      .setMaxLength(2000);

    const imageUrlInput = new TextInputBuilder()
      .setCustomId('image_url')
      .setLabel('URL da Imagem (opcional)')
      .setStyle(TextInputStyle.Short)
      .setPlaceholder('https://exemplo.com/imagem.gif')
      .setValue(config.templates?.welcomeChannelMessage?.imageUrl || '')
      .setRequired(false);

    const row1 = new ActionRowBuilder().addComponents(welcomeMessageInput);
    const row2 = new ActionRowBuilder().addComponents(dmMessageInput);
    const row3 = new ActionRowBuilder().addComponents(imageUrlInput);

    modal.addComponents(row1, row2, row3);

    await interaction.showModal(modal);
  }
};
