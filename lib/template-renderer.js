const { sanitizeInput } = require('./validator');

const DEFAULT_PLACEHOLDER_HANDLERS = {
  username: (context) => context.user?.username || context.member?.user?.username || '',
  displayName: (context) => context.member?.displayName || context.user?.displayName || context.user?.username || '',
  mention: (context) => context.user ? `<@${context.user.id}>` : '',
  tag: (context) => context.user?.tag || context.member?.user?.tag || '',
  id: (context) => context.user?.id || context.member?.user?.id || '',
  discriminator: (context) => context.user?.discriminator || context.member?.user?.discriminator || '',
  
  server: (context) => context.guild?.name || '',
  serverName: (context) => context.guild?.name || '',
  serverId: (context) => context.guild?.id || '',
  serverIcon: (context) => context.guild?.iconURL?.() || '',
  memberCount: (context) => context.guild?.memberCount?.toString() || '0',
  
  channel: (context) => context.channel?.name || '',
  channelName: (context) => context.channel?.name || '',
  channelId: (context) => context.channel?.id || '',
  channelMention: (context) => context.channel ? `<#${context.channel.id}>` : '',
  
  role: (context) => context.role?.name || '',
  roleName: (context) => context.role?.name || '',
  roleId: (context) => context.role?.id || '',
  roleMention: (context) => context.role ? `<@&${context.role.id}>` : '',
  
  date: () => new Date().toLocaleDateString('pt-BR'),
  time: () => new Date().toLocaleTimeString('pt-BR'),
  datetime: () => new Date().toLocaleString('pt-BR'),
  timestamp: () => `<t:${Math.floor(Date.now() / 1000)}:F>`,
  
  count: (context) => context.count?.toString() || '0',
  total: (context) => context.total?.toString() || '0',
  position: (context) => context.position?.toString() || '0'
};

function renderTemplate(template, context = {}, options = {}) {
  if (typeof template !== 'string') {
    return template;
  }

  const {
    placeholderHandlers = {},
    keepUnknownPlaceholders = false,
    sanitize = true,
    maxLength = 10000
  } = options;

  const handlers = { ...DEFAULT_PLACEHOLDER_HANDLERS, ...placeholderHandlers };

  let rendered = template;

  const placeholderRegex = /\{(\w+)\}/g;
  
  rendered = rendered.replace(placeholderRegex, (match, key) => {
    if (context.hasOwnProperty(key)) {
      return String(context[key]);
    }

    if (handlers[key]) {
      try {
        const value = handlers[key](context);
        return value !== null && value !== undefined ? String(value) : '';
      } catch (error) {
        console.error(`Erro ao processar placeholder {${key}}:`, error);
        return keepUnknownPlaceholders ? match : '';
      }
    }

    return keepUnknownPlaceholders ? match : '';
  });

  if (sanitize) {
    rendered = sanitizeTemplate(rendered);
  }

  if (rendered.length > maxLength) {
    rendered = rendered.substring(0, maxLength);
  }

  return rendered;
}

function sanitizeTemplate(text) {
  if (typeof text !== 'string') return text;
  
  let sanitized = text
    .replace(/@(everyone|here)/gi, '@\u200b$1')
    .replace(/<@[!&]?\d+>/g, (match) => {
      return match;
    });

  sanitized = sanitizeInput(sanitized);

  return sanitized;
}

function renderMultipleTemplates(templates, context = {}, options = {}) {
  if (typeof templates === 'string') {
    return renderTemplate(templates, context, options);
  }

  if (Array.isArray(templates)) {
    return templates.map(template => renderTemplate(template, context, options));
  }

  if (typeof templates === 'object' && templates !== null) {
    const rendered = {};
    for (const [key, value] of Object.entries(templates)) {
      if (typeof value === 'string') {
        rendered[key] = renderTemplate(value, context, options);
      } else if (typeof value === 'object' && value !== null) {
        rendered[key] = renderMultipleTemplates(value, context, options);
      } else {
        rendered[key] = value;
      }
    }
    return rendered;
  }

  return templates;
}

function renderEmbed(embedTemplate, context = {}, options = {}) {
  const rendered = {};

  if (embedTemplate.title) {
    rendered.title = renderTemplate(embedTemplate.title, context, options);
  }

  if (embedTemplate.description) {
    rendered.description = renderTemplate(embedTemplate.description, context, options);
  }

  if (embedTemplate.footer?.text) {
    rendered.footer = {
      ...embedTemplate.footer,
      text: renderTemplate(embedTemplate.footer.text, context, options)
    };
  }

  if (embedTemplate.author?.name) {
    rendered.author = {
      ...embedTemplate.author,
      name: renderTemplate(embedTemplate.author.name, context, options)
    };
  }

  if (embedTemplate.fields && Array.isArray(embedTemplate.fields)) {
    rendered.fields = embedTemplate.fields.map(field => ({
      name: renderTemplate(field.name, context, options),
      value: renderTemplate(field.value, context, options),
      inline: field.inline || false
    }));
  }

  if (embedTemplate.color !== undefined) {
    rendered.color = embedTemplate.color;
  }

  if (embedTemplate.thumbnail) {
    rendered.thumbnail = embedTemplate.thumbnail;
  }

  if (embedTemplate.image) {
    rendered.image = embedTemplate.image;
  }

  if (embedTemplate.timestamp !== undefined) {
    rendered.timestamp = embedTemplate.timestamp;
  }

  if (embedTemplate.url) {
    rendered.url = embedTemplate.url;
  }

  return rendered;
}

function renderMessage(messageTemplate, context = {}, options = {}) {
  const rendered = {};

  if (messageTemplate.content) {
    rendered.content = renderTemplate(messageTemplate.content, context, options);
  }

  if (messageTemplate.embeds && Array.isArray(messageTemplate.embeds)) {
    rendered.embeds = messageTemplate.embeds.map(embed => 
      renderEmbed(embed, context, options)
    );
  }

  if (messageTemplate.components) {
    rendered.components = messageTemplate.components;
  }

  if (messageTemplate.ephemeral !== undefined) {
    rendered.ephemeral = messageTemplate.ephemeral;
  }

  return rendered;
}

function addPlaceholderHandler(name, handler) {
  if (typeof name !== 'string' || typeof handler !== 'function') {
    throw new Error('addPlaceholderHandler requer um nome (string) e um handler (função)');
  }

  DEFAULT_PLACEHOLDER_HANDLERS[name] = handler;
}

function removePlaceholderHandler(name) {
  delete DEFAULT_PLACEHOLDER_HANDLERS[name];
}

function getAvailablePlaceholders() {
  return Object.keys(DEFAULT_PLACEHOLDER_HANDLERS);
}

module.exports = {
  renderTemplate,
  renderMultipleTemplates,
  renderEmbed,
  renderMessage,
  sanitizeTemplate,
  addPlaceholderHandler,
  removePlaceholderHandler,
  getAvailablePlaceholders,
  DEFAULT_PLACEHOLDER_HANDLERS
};
