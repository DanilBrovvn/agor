require('dotenv').config();
const { Telegraf } = require('telegraf');
const Handlers = require('./handlers'); // Keep original handlers for compatibility
const EnhancedHandlers = require('./handlers/enhanced');
const Utils = require('./utils');
const Database = require('./config/database');

// Initialize database
async function initializeDatabase() {
  try {
    await Database.connect();
    await Database.runMigrations();
    console.log('✅ Database initialized successfully');
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    process.exit(1);
  }
}

// Создание экземпляра бота
const bot = new Telegraf(process.env.BOT_TOKEN || 'YOUR_BOT_TOKEN_HERE');

// Initialize enhanced handlers
const enhancedHandlers = new EnhancedHandlers(bot);

// Middleware для логирования
bot.use((ctx, next) => {
  const user = ctx.from;
  const message = ctx.message?.text || ctx.callbackQuery?.data || 'unknown';
  console.log(`[${new Date().toISOString()}] User ${user.id} (${user.first_name}): ${message}`);
  return next();
});

// Enhanced commands
bot.start((ctx) => enhancedHandlers.start(ctx));
bot.command('end_chat', (ctx) => enhancedHandlers.endChat(ctx));
bot.command('approve_ad', (ctx) => enhancedHandlers.approveAd(ctx));
bot.command('reject_ad', (ctx) => enhancedHandlers.rejectAd(ctx));

// Keep original help command
bot.help((ctx) => {
  ctx.reply(`🏛️ *AgoraHub - Помощь*

*Основные команды:*
/start - Главное меню
/help - Показать эту справку

*Как пользоваться:*
1️⃣ Найдите нужную услугу через поиск
2️⃣ Выберите подходящего исполнителя  
3️⃣ Свяжитесь напрямую или оставьте запрос
4️⃣ Оцените качество работы

*Для исполнителей:*
📢 Размещайте объявления бесплатно
⭐️ Получайте отзывы и рейтинг
💰 Увеличивайте доходы

Если возникли вопросы - воспользуйтесь разделом "Поддержка" в главном меню.`, {
    parse_mode: 'Markdown'
  });
});

// Enhanced callback handler
bot.on('callback_query', (ctx) => enhancedHandlers.handleCallback(ctx));

// Enhanced message handler
bot.on('text', (ctx) => enhancedHandlers.handleMessage(ctx));

// Keep original handlers for backward compatibility
bot.action('search_service', Handlers.searchService);
bot.action('profile', Handlers.showProfile);
bot.action('my_ads', Handlers.showMyAds);
bot.action('favorites', Handlers.showFavorites);
bot.action('support', Handlers.showSupport);
bot.action('about', Handlers.showAbout);

// Обработка ошибок
bot.catch((err, ctx) => {
  console.error('Bot error:', err);
  Utils.handleError(ctx, err);
});

// Запуск бота
const startBot = async () => {
  if (!process.env.BOT_TOKEN) {
    console.error('❌ BOT_TOKEN не найден в переменных окружения!');
    console.log('📝 Создайте файл .env и добавьте: BOT_TOKEN=your_bot_token_here');
    process.exit(1);
  }

  if (process.env.BOT_TOKEN === 'YOUR_BOT_TOKEN_HERE') {
    console.error('❌ Необходимо заменить BOT_TOKEN в файле .env!');
    console.log('');
    console.log('📋 Инструкция по получению токена:');
    console.log('1. Найдите @BotFather в Telegram');
    console.log('2. Отправьте команду /newbot');
    console.log('3. Следуйте инструкциям для создания бота');
    console.log('4. Скопируйте полученный токен в файл .env');
    console.log('');
    console.log('Формат токена: 123456789:ABCdefGHIjklMNOpqrsTUVwxyz');
    process.exit(1);
  }

  // Initialize database first
  await initializeDatabase();

  console.log('🚀 Запуск AgoraHub бота...');
  
  bot.launch()
    .then(() => {
      console.log('✅ AgoraHub бот успешно запущен!');
      console.log('📱 Найдите бота в Telegram и отправьте /start');
    })
    .catch(err => {
      console.error('❌ Ошибка запуска бота:', err.message);
      console.log('');
      console.log('💡 Возможные причины:');
      console.log('• Неверный токен бота (проверьте BOT_TOKEN в .env)');
      console.log('• Проблемы с интернет-соединением');
      console.log('• Бот заблокирован Telegram');
      console.log('');
      console.log('🔧 Для получения нового токена обратитесь к @BotFather');
      process.exit(1);
    });

  // Graceful stop with database cleanup
  process.once('SIGINT', async () => {
    console.log('🛑 Stopping bot...');
    await Database.close();
    bot.stop('SIGINT');
  });
  process.once('SIGTERM', async () => {
    console.log('🛑 Stopping bot...');
    await Database.close();
    bot.stop('SIGTERM');
  });
};

module.exports = { bot, startBot };

// Запуск, если файл выполняется напрямую
if (require.main === module) {
  startBot();
}