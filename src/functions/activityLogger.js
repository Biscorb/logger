import { app } from '@azure/functions';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Azure Function pour logger l'activité de l'API
 * Endpoint: POST /api/activity
 */
app.http('activityLogger', {
    methods: ['POST'],
    authLevel: 'function',
    handler: async (request, context) => {
        try {
            context.log('Réception d\'un log d\'activité');

            // Récupérer les données du body
            const body = await request.json();
            
            // Valider les données requises
            if (!body.timestamp || !body.level || !body.message) {
                return {
                    status: 400,
                    jsonBody: {
                        error: 'Données manquantes. Requis: timestamp, level, message'
                    }
                };
            }

            // Créer l'entrée de log
            const logEntry = {
                timestamp: body.timestamp,
                level: body.level,
                message: body.message,
                method: body.method || 'N/A',
                url: body.url || 'N/A',
                statusCode: body.statusCode || 'N/A',
                userId: body.userId || 'anonymous',
                duration: body.duration || 0,
                metadata: body.metadata || {}
            };

            // Écrire dans le fichier de log
            const logDir = path.join(__dirname, '..', '..', 'logs');
            
            // Créer le dossier logs s'il n'existe pas
            if (!fs.existsSync(logDir)) {
                fs.mkdirSync(logDir, { recursive: true });
            }

            // Nom du fichier basé sur la date
            const today = new Date().toISOString().split('T')[0];
            const logFile = path.join(logDir, `activity-${today}.log`);

            // Ajouter le log au fichier
            const logLine = JSON.stringify(logEntry) + '\n';
            fs.appendFileSync(logFile, logLine);

            context.log(`Log enregistré: ${body.level} - ${body.message}`);

            return {
                status: 200,
                jsonBody: {
                    success: true,
                    message: 'Log enregistré avec succès',
                    logEntry: logEntry
                }
            };

        } catch (error) {
            context.error('Erreur lors de l\'enregistrement du log:', error);
            
            return {
                status: 500,
                jsonBody: {
                    error: 'Erreur interne du serveur',
                    details: error.message
                }
            };
        }
    }
});
