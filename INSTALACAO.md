# 🚀 Guia Rápido de Instalação

## Bot de Recepção - Versão Standalone

Este bot é **100% independente** e pode ser instalado e executado em qualquer lugar!

---

## 📋 Pré-requisitos

1. **Node.js** (versão 16 ou superior)
2. **MySQL** (versão 5.7 ou superior)
3. **Token do Discord Bot** ([Como obter](https://discord.com/developers/applications))

---

## ⚡ Instalação Rápida (5 minutos)

### 1️⃣ Copie a pasta `bot-recep`
Você pode copiar apenas esta pasta para qualquer lugar. Ela contém tudo o que precisa!

### 2️⃣ Configure as variáveis de ambiente
```bash
cd bot-recep
cp .env.example .env
```

Edite o arquivo `.env` e configure:
```env
# Token do seu bot Discord
DISCORD_BOT_TOKEN=cole_seu_token_aqui

# Configurações do MySQL
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=sua_senha_mysql
DB_NAME=thuglife
```

### 3️⃣ Crie o banco de dados
```bash
# Crie o banco de dados
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS thuglife;"

# Importe a tabela
mysql -u root -p thuglife < members.sql
```

### 4️⃣ Instale as dependências
```bash
npm install
```

### 5️⃣ Inicie o bot
```bash
npm start
```

✅ **Pronto!** Seu bot está rodando!

---

## 🎮 Primeiros Passos no Discord

### Configuração Inicial

1. Convide o bot para seu servidor Discord
2. No Discord, execute:
   ```
   /setup run
   ```
3. O bot criará automaticamente:
   - Uma categoria "👋 ・ Recepção"
   - Um canal "boas-vindas"

### Personalizar Mensagens

Execute o comando:
```
/setup messages
```

Um modal será aberto onde você pode configurar:
- Mensagem do canal de boas-vindas
- Mensagem DM para novos membros
- URL de imagem (opcional)

**Variáveis disponíveis:**
- `{mention}` - Menciona o usuário
- `{username}` - Nome do usuário
- `{server}` - Nome do servidor
- `{memberCount}` - Total de membros
- `{tag}` - Tag completo (usuario#0000)
- `{id}` - ID do Discord

### Exemplo de Mensagem
```
Bem-vindo {mention} ao servidor {server}! 🎉

Você é o membro número {memberCount}! 
```

---

## 🔧 Resolução de Problemas

### Erro: "Token inválido"
- Verifique se o token no `.env` está correto
- Certifique-se de que não há espaços extras

### Erro: "Não consegue conectar ao MySQL"
- Verifique se o MySQL está rodando
- Confirme usuário e senha no `.env`
- Teste a conexão: `mysql -u root -p`

### Erro: "Módulo não encontrado"
- Execute: `npm install`
- Certifique-se de estar na pasta `bot-recep`

### Bot não responde aos comandos
- Verifique se o bot tem permissões de administrador
- Certifique-se de que os comandos foram registrados (o bot faz isso automaticamente ao iniciar)

---

## 📁 O que está incluído?

```
bot-recep/
├── lib/                    ← Todas as bibliotecas necessárias
├── commands/               ← Comandos do Discord
├── services/               ← Lógica de negócio
├── data/                   ← Dados persistentes
├── logs/                   ← Logs do sistema
├── index.js                ← Arquivo principal
├── package.json            ← Todas as dependências
├── .env.example            ← Exemplo de configuração
├── members.sql             ← Schema do banco de dados
└── README.md               ← Documentação completa
```

**Nenhuma pasta externa é necessária!** Tudo está autocontido.

---

## 💡 Dicas

- Use `npm start` para produção
- Use `npm run dev` para desenvolvimento (mesmo comando)
- Logs são salvos em `logs/` automaticamente
- Configurações são salvas em `data/config.json`

---

## 📞 Suporte

Leia o `README.md` para documentação completa sobre:
- Comandos administrativos
- Configurações avançadas
- Sistema de segurança
- Estrutura do banco de dados

---

**Divirta-se com seu bot de boas-vindas! 🎉**
