const Joi = require('joi');

const discordIdPattern = /^\d{17,19}$/;

const discordIdSchema = Joi.string()
  .pattern(discordIdPattern)
  .messages({
    'string.pattern.base': 'ID Discord inválido. Deve conter entre 17 e 19 dígitos.'
  });

const schemas = {
  botConfig: Joi.object({
    botId: Joi.string().required(),
    guildId: discordIdSchema.required(),
    channelId: discordIdSchema.optional(),
    categoryId: discordIdSchema.optional(),
    roleId: discordIdSchema.optional(),
    settings: Joi.object().optional(),
    templates: Joi.object().optional(),
    enabled: Joi.boolean().default(true),
    version: Joi.number().integer().min(1).default(1),
    metadata: Joi.object({
      createdAt: Joi.date().default(() => new Date()),
      updatedAt: Joi.date().default(() => new Date()),
      createdBy: discordIdSchema.optional(),
      updatedBy: discordIdSchema.optional(),
      description: Joi.string().max(500).optional(),
      tags: Joi.array().items(Joi.string()).optional()
    }).optional()
  }),

  category: Joi.object({
    name: Joi.string().min(1).max(100).required(),
    emoji: Joi.string().max(10).optional().allow('', null),
    position: Joi.number().integer().min(0).optional().allow(null),
    id: discordIdSchema.optional()
  }),

  channel: Joi.object({
    name: Joi.string().min(1).max(100).required(),
    type: Joi.alternatives().try(
      Joi.string(),
      Joi.number()
    ).optional(),
    topic: Joi.string().max(1024).optional().allow('', null),
    permissions: Joi.array().optional().default([]),
    position: Joi.number().integer().min(0).optional().allow(null),
    nsfw: Joi.boolean().optional().default(false),
    parent: Joi.alternatives().try(discordIdSchema, Joi.object()).optional().allow(null),
    rateLimitPerUser: Joi.number().integer().min(0).max(21600).optional().allow(null),
    id: discordIdSchema.optional()
  }),

  message: Joi.object({
    content: Joi.string().max(2000).optional().allow('', null),
    embeds: Joi.array().max(10).optional().default([]),
    components: Joi.array().max(5).optional().default([]),
    ephemeral: Joi.boolean().optional().default(false)
  })
};

function sanitizeInput(input) {
  if (typeof input !== 'string') return input;
  
  return input
    .trim()
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/[<>]/g, '')
    .substring(0, 10000);
}

function validate(schema, data, options = {}) {
  const defaultOptions = {
    abortEarly: false,
    stripUnknown: true,
    ...options
  };

  const { error, value } = schema.validate(data, defaultOptions);

  if (error) {
    const errors = error.details.map(detail => ({
      field: detail.path.join('.'),
      message: detail.message,
      type: detail.type
    }));

    return {
      valid: false,
      errors,
      data: null
    };
  }

  return {
    valid: true,
    errors: [],
    data: value
  };
}

function isValidDiscordId(id) {
  return discordIdPattern.test(id);
}

module.exports = {
  schemas,
  validate,
  sanitizeInput,
  isValidDiscordId,
  discordIdSchema
};
