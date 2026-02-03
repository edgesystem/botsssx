const { EmbedBuilder, PermissionFlagsBits } = require('discord.js');

class RateLimiter {
  constructor(maxRequests = 5, windowMs = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
    this.requests = new Map();
  }

  isRateLimited(key) {
    const now = Date.now();
    const userRequests = this.requests.get(key) || [];
    
    const validRequests = userRequests.filter(timestamp => now - timestamp < this.windowMs);
    
    if (validRequests.length >= this.maxRequests) {
      return {
        limited: true,
        retryAfter: this.windowMs - (now - validRequests[0])
      };
    }

    validRequests.push(now);
    this.requests.set(key, validRequests);

    return {
      limited: false,
      remaining: this.maxRequests - validRequests.length
    };
  }

  reset(key) {
    this.requests.delete(key);
  }

  clear() {
    this.requests.clear();
  }
}

function formatEmbed(options = {}) {
  const {
    title,
    description,
    color = 0x5865F2,
    fields = [],
    footer,
    timestamp = true,
    thumbnail,
    image,
    author,
    url
  } = options;

  const embed = new EmbedBuilder();

  if (title) embed.setTitle(title);
  if (description) embed.setDescription(description);
  if (color) embed.setColor(color);
  if (fields.length > 0) embed.addFields(fields);
  if (footer) {
    embed.setFooter(
      typeof footer === 'string' 
        ? { text: footer }
        : footer
    );
  }
  if (timestamp) embed.setTimestamp();
  if (thumbnail) embed.setThumbnail(thumbnail);
  if (image) embed.setImage(image);
  if (author) embed.setAuthor(author);
  if (url) embed.setURL(url);

  return embed;
}

function formatSuccessEmbed(title, description, additionalOptions = {}) {
  return formatEmbed({
    title: `✅ ${title}`,
    description,
    color: 0x57F287,
    ...additionalOptions
  });
}

function formatErrorEmbed(title, description, additionalOptions = {}) {
  return formatEmbed({
    title: `❌ ${title}`,
    description,
    color: 0xED4245,
    ...additionalOptions
  });
}

function formatWarningEmbed(title, description, additionalOptions = {}) {
  return formatEmbed({
    title: `⚠️ ${title}`,
    description,
    color: 0xFEE75C,
    ...additionalOptions
  });
}

function formatInfoEmbed(title, description, additionalOptions = {}) {
  return formatEmbed({
    title: `ℹ️ ${title}`,
    description,
    color: 0x5865F2,
    ...additionalOptions
  });
}

async function checkPermissions(member, permissions = [], channel = null) {
  if (!member) {
    return {
      hasPermission: false,
      missing: permissions,
      reason: 'Membro não encontrado'
    };
  }

  const targetChannel = channel || member.guild.channels.cache.first();
  
  if (!targetChannel) {
    return {
      hasPermission: false,
      missing: permissions,
      reason: 'Canal não encontrado'
    };
  }

  const missingPermissions = [];
  
  for (const permission of permissions) {
    const hasPermission = channel 
      ? member.permissionsIn(channel).has(permission)
      : member.permissions.has(permission);
      
    if (!hasPermission) {
      missingPermissions.push(permission);
    }
  }

  return {
    hasPermission: missingPermissions.length === 0,
    missing: missingPermissions,
    reason: missingPermissions.length > 0 
      ? `Permissões faltando: ${missingPermissions.join(', ')}`
      : null
  };
}

function formatDuration(ms) {
  const seconds = Math.floor(ms / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `${days}d ${hours % 24}h`;
  if (hours > 0) return `${hours}h ${minutes % 60}m`;
  if (minutes > 0) return `${minutes}m ${seconds % 60}s`;
  return `${seconds}s`;
}

function formatTimestamp(date, style = 'F') {
  const timestamp = date instanceof Date ? date.getTime() : date;
  return `<t:${Math.floor(timestamp / 1000)}:${style}>`;
}

function truncateString(str, maxLength = 100, suffix = '...') {
  if (!str || str.length <= maxLength) return str;
  return str.substring(0, maxLength - suffix.length) + suffix;
}

function chunkArray(array, size) {
  const chunks = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}

async function fetchMemberSafely(guild, userId) {
  try {
    return await guild.members.fetch(userId);
  } catch (error) {
    return null;
  }
}

async function fetchChannelSafely(client, channelId) {
  try {
    return await client.channels.fetch(channelId);
  } catch (error) {
    return null;
  }
}

async function sendSafely(target, content) {
  try {
    if (typeof content === 'string') {
      return await target.send({ content });
    }
    return await target.send(content);
  } catch (error) {
    return null;
  }
}

async function replyOrSend(interaction, content, ephemeral = false) {
  try {
    if (interaction.deferred || interaction.replied) {
      return await interaction.editReply(content);
    }
    
    if (typeof content === 'string') {
      return await interaction.reply({ content, ephemeral });
    }
    
    return await interaction.reply({ ...content, ephemeral });
  } catch (error) {
    try {
      return await interaction.channel.send(content);
    } catch (sendError) {
      return null;
    }
  }
}

function parseTime(timeStr) {
  const regex = /^(\d+)([smhd])$/;
  const match = timeStr.match(regex);
  
  if (!match) return null;
  
  const value = parseInt(match[1]);
  const unit = match[2];
  
  const multipliers = {
    s: 1000,
    m: 60000,
    h: 3600000,
    d: 86400000
  };
  
  return value * multipliers[unit];
}

function getProgressBar(current, max, length = 10) {
  const percentage = Math.min(Math.max(current / max, 0), 1);
  const filled = Math.round(percentage * length);
  const empty = length - filled;
  
  return `[${'█'.repeat(filled)}${'░'.repeat(empty)}] ${Math.round(percentage * 100)}%`;
}

const COMMON_PERMISSIONS = {
  ADMIN: PermissionFlagsBits.Administrator,
  MANAGE_GUILD: PermissionFlagsBits.ManageGuild,
  MANAGE_CHANNELS: PermissionFlagsBits.ManageChannels,
  MANAGE_ROLES: PermissionFlagsBits.ManageRoles,
  MANAGE_MESSAGES: PermissionFlagsBits.ManageMessages,
  KICK_MEMBERS: PermissionFlagsBits.KickMembers,
  BAN_MEMBERS: PermissionFlagsBits.BanMembers,
  SEND_MESSAGES: PermissionFlagsBits.SendMessages,
  VIEW_CHANNEL: PermissionFlagsBits.ViewChannel,
  EMBED_LINKS: PermissionFlagsBits.EmbedLinks,
  ATTACH_FILES: PermissionFlagsBits.AttachFiles,
  READ_MESSAGE_HISTORY: PermissionFlagsBits.ReadMessageHistory,
  MENTION_EVERYONE: PermissionFlagsBits.MentionEveryone,
  USE_EXTERNAL_EMOJIS: PermissionFlagsBits.UseExternalEmojis
};

module.exports = {
  RateLimiter,
  formatEmbed,
  formatSuccessEmbed,
  formatErrorEmbed,
  formatWarningEmbed,
  formatInfoEmbed,
  checkPermissions,
  formatDuration,
  formatTimestamp,
  truncateString,
  chunkArray,
  fetchMemberSafely,
  fetchChannelSafely,
  sendSafely,
  replyOrSend,
  parseTime,
  getProgressBar,
  COMMON_PERMISSIONS
};
