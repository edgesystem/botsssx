# Bot de Recepção (Boas-Vindas) 👋

**Bot totalmente independente** de boas-vindas para Discord com mensagens personalizáveis e rastreamento em banco de dados MySQL.

> ✅ **Versão Standalone**: Este bot não precisa de outras pastas ou dependências externas. Todas as bibliotecas necessárias estão incluídas!

## ✨ Funcionalidades

### 🎯 Principais
- **Mensagens de Boas-Vindas no Canal**: Mensagens automáticas personalizadas quando um membro entra
- **DMs Personalizadas**: Envia mensagem privada para o novo membro
- **Setup Automático**: Cria categoria e canal de boas-vindas com um comando
- **Templates Configuráveis**: Personalize as mensagens através de modal interativo
- **Rastreamento de Membros**: Registra todos os membros em banco de dados MySQL
- **Sistema Anti-Duplicação**: Evita mensagens duplicadas com rate limiting

### 📊 Sistema de Variáveis
Use estas variáveis nas mensagens personalizadas:
- `{mention}` - Menciona o membro (@usuário)
- `{username}` - Nome de usuário
- `{tag}` - Tag completo (usuário#0000)
- `{id}` - ID do Discord
- `{server}` - Nome do servidor
- `{memberCount}` - Número total de membros

## 🚀 Configuração Rápida

### 1. Configurar Token
**Opção A: Replit Secrets (Recomendado)**
1. Abra a aba "Secrets" no Replit
2. Adicione: `DISCORD_TOKEN` = seu token do Discord

**Opção B: Arquivo .env**
1. Copie `.env.example` para `.env`
2. Configure `DISCORD_BOT_TOKEN=seu_token_aqui`

### 2. Configurar Banco de Dados
No arquivo `.env`:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=sua_senha
DB_PORT=3306
DB_NAME=thuglife
```

### 3. Criar Tabela no Banco
Execute o arquivo `members.sql`:
```bash
mysql -u root -p thuglife < members.sql
```

### 4. Instalar Dependências
```bash
npm install
```

> 💡 **Dica**: Todas as dependências necessárias estão no `package.json`. Nenhuma configuração externa necessária!

### 5. Iniciar o Bot
```bash
npm start
```

Ou para desenvolvimento:
```bash
npm run dev
```

## 🎮 Comandos Discord

### `/setup run`
Cria automaticamente categoria e canal de boas-vindas.

**Opções:**
- `emoji` - Emoji para a categoria (padrão: 👋)
- `nome-categoria` - Nome da categoria (padrão: Recepção)
- `nome-canal` - Nome do canal (padrão: boas-vindas)

**Exemplo:**
```
/setup run emoji:🎉 nome-categoria:Bem-Vindos
```

### `/setup messages`
Abre modal para configurar mensagens de boas-vindas.

Permite personalizar:
- Mensagem do canal de boas-vindas
- Mensagem DM
- URL da imagem (opcional)

## 📁 Estrutura do Projeto

```
bot-recep/
├── commands/           # Comandos slash
│   └── setup.js
├── services/           # Serviços principais
│   ├── memberService.js
│   └── messageService.js
├── lib/                # Bibliotecas internas (INDEPENDENTE!)
│   ├── logger.js       # Sistema de logs com Winston
│   ├── database.js     # Gerenciamento MySQL
│   ├── discord-utils.js # Utilitários Discord
│   ├── config-storage.js # Sistema de configuração
│   ├── template-renderer.js # Renderização de templates
│   ├── setup-helper.js # Helpers de setup
│   ├── validator.js    # Validação de dados
│   └── index.js        # Exportações da lib
├── data/               # Dados persistentes
│   └── config.json
├── logs/               # Logs do sistema
├── index.js            # Arquivo principal
├── config.js           # Configurações
├── defaultTemplates.js # Templates padrão
├── members.sql         # Schema do banco
├── package.json        # Dependências (tudo incluído!)
└── .env.example        # Exemplo de configuração
```

## 🔧 Configurações Avançadas

### IDs de Canais e Roles
Configure no `.env`:
```env
WELCOME_CHANNEL_ID=     # ID do canal (opcional - use /setup run)
WELCOME_ROLE_ID=        # ID do cargo para novos membros
SECURITY_ALERT_CHANNEL_ID=  # Canal para alertas de segurança
```

### Performance
```env
LOG_LEVEL=info          # debug, info, warn, error
NODE_ENV=production     # development, production
```

## 🛡️ Sistema de Segurança

- **Rate Limiting**: Evita processamento duplicado de membros
- **Verificação de Duplicatas**: Checa banco de dados antes de enviar mensagens
- **Alertas de Segurança**: Notifica sobre tentativas de reentrada
- **Logs Estruturados**: Sistema completo de logging com winston

## 📝 Comandos de Administração

Comandos com prefixo `!` (apenas para administradores):

- `!status-recep` - Exibe estatísticas dos membros
- `!registrar-todos` - Registra todos os membros do servidor
- `!verifyWelcome` - Verifica e reenvia mensagens faltantes
- `!resendWelcome` - Reenvia mensagens para membros específicos
- `!limpar-chat` - Limpa mensagens do canal de boas-vindas
- `!enviar-dm @usuário` - Envia DM personalizada para um membro

## 📦 Bibliotecas Internas

Este bot é **100% independente** e inclui sua própria biblioteca interna (`/lib`) com:

- **Logger** (`winston`): Sistema de logs estruturados com rotação diária
- **Database** (`mysql2`): Pool de conexões MySQL com auto-reconexão
- **Discord Utils**: Formatação de embeds, rate limiting, utilitários
- **ConfigStorage** (`lowdb`): Sistema de configuração persistente em JSON
- **Template Renderer**: Renderização de mensagens com variáveis dinâmicas
- **Setup Helpers**: Criação automática de categorias e canais
- **Validator** (`joi`): Validação de dados e sanitização

### Dependências do package.json

Todas as dependências estão incluídas no `package.json`:
```json
{
  "discord.js": "^14.19.3",
  "dotenv": "^16.5.0",
  "joi": "^17.11.0",
  "lowdb": "^7.0.1",
  "mysql2": "^3.14.1",
  "winston": "^3.11.0",
  "winston-daily-rotate-file": "^4.7.1"
}
```

## 📊 Banco de Dados

### Tabela: members
- `id` - ID do Discord (VARCHAR 20, PRIMARY KEY)
- `username` - Nome de usuário (VARCHAR 100)
- `avatar_url` - URL do avatar (TEXT)
- `joined_at` - Data de entrada (DATETIME)
- `welcomeSent` - Mensagem enviada (BOOLEAN)
- `dmSent` - DM enviada (BOOLEAN)
- `last_updated` - Última atualização (TIMESTAMP)

## 🤝 Contribuindo

Este bot faz parte do projeto **E os Cria Roleplay**.

## 📄 Licença

ISC License
