const { ChannelType, PermissionFlagsBits } = require('discord.js');
const { formatSuccessEmbed, formatErrorEmbed } = require('./discord-utils');
const { renderTemplate, renderEmbed, renderMessage } = require('./template-renderer');
const { validate, schemas } = require('./validator');

function formatCategoryName(name, emoji = null) {
  if (emoji) {
    return `${emoji} ・ ${name}`;
  }
  return name;
}

async function createCategory(guild, options = {}, logger = null) {
  const {
    name,
    emoji = null,
    position = null,
    checkExisting = true
  } = options;

  if (schemas.category) {
    const validation = validate(schemas.category, { name, emoji, position });
    
    if (!validation.valid) {
      throw new Error(`Validação de categoria falhou: ${JSON.stringify(validation.errors)}`);
    }
  }

  const formattedName = formatCategoryName(name, emoji);

  if (checkExisting) {
    const existing = guild.channels.cache.find(
      c => c.type === ChannelType.GuildCategory && c.name === formattedName
    );

    if (existing) {
      if (logger) {
        logger.info(`Categoria já existe: ${formattedName}`, { categoryId: existing.id });
      }
      return existing;
    }
  }

  try {
    const category = await guild.channels.create({
      name: formattedName,
      type: ChannelType.GuildCategory,
      position: position !== null ? position : undefined
    });

    if (logger) {
      logger.info(`Categoria criada: ${formattedName}`, { categoryId: category.id });
    }

    return category;
  } catch (error) {
    if (logger) {
      logger.error('Erro ao criar categoria', { name: formattedName, error: error.message });
    }
    throw error;
  }
}

async function createChannel(guild, options = {}, logger = null) {
  const {
    name,
    type = ChannelType.GuildText,
    topic = null,
    parent = null,
    permissions = [],
    position = null,
    nsfw = false,
    rateLimitPerUser = null,
    checkExisting = true
  } = options;

  if (schemas.channel) {
    const validation = validate(schemas.channel, {
      name,
      type,
      topic,
      parent,
      permissions,
      position,
      nsfw,
      rateLimitPerUser
    });

    if (!validation.valid) {
      throw new Error(`Validação de canal falhou: ${JSON.stringify(validation.errors)}`);
    }
  }

  if (checkExisting) {
    const existing = guild.channels.cache.find(
      c => c.name === name && c.parentId === parent?.id
    );

    if (existing) {
      if (logger) {
        logger.info(`Canal já existe: ${name}`, { channelId: existing.id });
      }
      return existing;
    }
  }

  try {
    const channelOptions = {
      name,
      type,
      parent: parent?.id || parent,
      position: position !== null ? position : undefined,
      nsfw
    };

    if (topic && type === ChannelType.GuildText) {
      channelOptions.topic = topic;
    }

    if (rateLimitPerUser !== null && type === ChannelType.GuildText) {
      channelOptions.rateLimitPerUser = rateLimitPerUser;
    }

    if (permissions.length > 0) {
      channelOptions.permissionOverwrites = permissions.map(perm => ({
        id: perm.id,
        type: perm.type,
        allow: perm.allow || [],
        deny: perm.deny || []
      }));
    }

    const channel = await guild.channels.create(channelOptions);

    if (logger) {
      logger.info(`Canal criado: ${name}`, { channelId: channel.id, type });
    }

    return channel;
  } catch (error) {
    if (logger) {
      logger.error('Erro ao criar canal', { name, error: error.message });
    }
    throw error;
  }
}

async function sendConfiguredMessage(channel, messageTemplate, context = {}, options = {}, logger = null) {
  const {
    validateMessage = true
  } = options;

  let renderedMessage;

  if (typeof messageTemplate === 'string') {
    renderedMessage = { content: renderTemplate(messageTemplate, context) };
  } else {
    renderedMessage = renderMessage(messageTemplate, context);
  }

  if (validateMessage && schemas.message) {
    const validation = validate(schemas.message, renderedMessage);
    
    if (!validation.valid) {
      throw new Error(`Validação de mensagem falhou: ${JSON.stringify(validation.errors)}`);
    }
  }

  try {
    const message = await channel.send(renderedMessage);

    if (logger) {
      logger.info('Mensagem enviada com sucesso', { 
        channelId: channel.id, 
        messageId: message.id 
      });
    }

    return message;
  } catch (error) {
    if (logger) {
      logger.error('Erro ao enviar mensagem', { 
        channelId: channel.id, 
        error: error.message 
      });
    }
    throw error;
  }
}

function createDefaultPermissions(guild, options = {}) {
  const {
    supportRole = null,
    everyoneCanView = false,
    everyoneCanSend = false
  } = options;

  const permissions = [];

  permissions.push({
    id: guild.roles.everyone.id,
    type: 'role',
    allow: everyoneCanView ? [PermissionFlagsBits.ViewChannel] : [],
    deny: everyoneCanView ? [] : [PermissionFlagsBits.ViewChannel]
  });

  if (!everyoneCanSend && everyoneCanView) {
    permissions.push({
      id: guild.roles.everyone.id,
      type: 'role',
      deny: [PermissionFlagsBits.SendMessages]
    });
  }

  if (supportRole) {
    permissions.push({
      id: supportRole.id,
      type: 'role',
      allow: [
        PermissionFlagsBits.ViewChannel,
        PermissionFlagsBits.SendMessages,
        PermissionFlagsBits.ManageMessages,
        PermissionFlagsBits.ReadMessageHistory,
        PermissionFlagsBits.AttachFiles,
        PermissionFlagsBits.EmbedLinks
      ]
    });
  }

  return permissions;
}

module.exports = {
  formatCategoryName,
  createCategory,
  createChannel,
  sendConfiguredMessage,
  createDefaultPermissions
};
