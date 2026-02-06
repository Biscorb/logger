/**
 * Exemple d'intégration avec votre API
 * Créez ce fichier dans votre dossier api/src/utils/
 */

/**
 * Configuration de l'URL du logger
 * En développement: http://localhost:7071/api/activity
 * En production: https://<function-app>.azurewebsites.net/api/activity
 */
const LOGGER_URL = process.env.LOGGER_URL || 'http://localhost:7071/api/activity';
const LOGGER_KEY = process.env.LOGGER_KEY || ''; // Clé API pour la production

/**
 * Envoie un log d'activité à l'Azure Function
 * @param {Object} logData - Données du log
 * @returns {Promise<boolean>} - true si le log a été envoyé avec succès
 */
export async function sendActivityLog(logData) {
  try {
    const url = LOGGER_KEY ? `${LOGGER_URL}?code=${LOGGER_KEY}` : LOGGER_URL;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(logData),
    });

    if (!response.ok) {
      console.error('Erreur lors de l\'envoi du log:', response.statusText);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Erreur lors de l\'envoi du log:', error.message);
    return false;
  }
}

/**
 * Middleware Express pour logger automatiquement les requêtes
 * À utiliser dans votre api/src/index.js
 */
export function activityLoggerMiddleware(req, res, next) {
  const startTime = Date.now();
  
  // Capturer la réponse
  res.on('finish', async () => {
    const duration = Date.now() - startTime;
    
    const logData = {
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      level: res.statusCode >= 400 ? (res.statusCode >= 500 ? 'error' : 'warning') : 'info',
      message: `${req.method} ${req.path} - ${res.statusCode}`,
      method: req.method,
      url: req.originalUrl || req.url,
      statusCode: res.statusCode,
      userId: req.user?.id || 'anonymous',
      duration: duration,
      metadata: {
        ip: req.ip || req.connection?.remoteAddress,
        userAgent: req.get('user-agent'),
        query: req.query,
      }
    };

    // Envoyer le log de manière asynchrone sans bloquer la réponse
    sendActivityLog(logData).catch(err => {
      console.error('Erreur non gérée lors de l\'envoi du log:', err);
    });
  });
  
  next();
}

/**
 * Fonction helper pour logger des événements spécifiques
 * @param {string} level - Niveau du log (info, warning, error, debug)
 * @param {string} message - Message du log
 * @param {Object} metadata - Métadonnées additionnelles
 */
export async function logEvent(level, message, metadata = {}) {
  const logData = {
    timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
    level,
    message,
    metadata
  };

  return sendActivityLog(logData);
}
