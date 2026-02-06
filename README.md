# Logger - Azure Function pour Activity Logging

Cette Azure Function permet de centraliser et stocker les logs d'activité de votre API.

## 📋 Prérequis

- Node.js 18 ou supérieur
- Azure Functions Core Tools v4
- Un compte Azure (pour le déploiement)

## 🚀 Installation

```bash
npm install
```

## 💻 Développement local

Pour démarrer la fonction en local:

```bash
npm start
```

La fonction sera accessible à l'adresse: `http://localhost:7071/api/activity`

## 📤 Utilisation

### Endpoint

**POST** `/api/activity`

### Format de la requête

```json
{
  "timestamp": "2026-02-06 14:30:00",
  "level": "info",
  "message": "User login successful",
  "method": "POST",
  "url": "/api/auth/login",
  "statusCode": 200,
  "userId": "user123",
  "duration": 145,
  "metadata": {
    "ip": "192.168.1.1",
    "userAgent": "Mozilla/5.0..."
  }
}
```

### Champs requis

- `timestamp` : Date et heure du log
- `level` : Niveau de log (info, warning, error, debug)
- `message` : Message descriptif

### Champs optionnels

- `method` : Méthode HTTP (GET, POST, etc.)
- `url` : URL de la requête
- `statusCode` : Code de statut HTTP
- `userId` : Identifiant de l'utilisateur
- `duration` : Durée de la requête en ms
- `metadata` : Informations additionnelles

### Exemple avec curl

```bash
curl -X POST http://localhost:7071/api/activity \
  -H "Content-Type: application/json" \
  -d '{
    "timestamp": "2026-02-06 14:30:00",
    "level": "info",
    "message": "User logged in",
    "method": "POST",
    "url": "/api/auth/login",
    "statusCode": 200,
    "userId": "user123"
  }'
```

## 📁 Stockage des logs

Les logs sont stockés dans le dossier `logs/` avec un fichier par jour:
- Format: `activity-YYYY-MM-DD.log`
- Exemple: `activity-2026-02-06.log`

## 🔗 Intégration avec votre API

Pour envoyer des logs depuis votre API Express:

```javascript
import axios from 'axios';

// Fonction helper pour envoyer les logs
async function sendActivityLog(logData) {
  try {
    await axios.post('http://localhost:7071/api/activity', logData);
  } catch (error) {
    console.error('Erreur lors de l\'envoi du log:', error);
  }
}

// Middleware Express pour logger toutes les requêtes
app.use((req, res, next) => {
  const startTime = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    
    sendActivityLog({
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 19),
      level: res.statusCode >= 400 ? 'error' : 'info',
      message: `${req.method} ${req.path}`,
      method: req.method,
      url: req.path,
      statusCode: res.statusCode,
      userId: req.user?.id || 'anonymous',
      duration: duration,
      metadata: {
        ip: req.ip,
        userAgent: req.get('user-agent')
      }
    });
  });
  
  next();
});
```

## ☁️ Déploiement sur Azure

### 1. Se connecter à Azure

```bash
az login
```

### 2. Créer une Function App

```bash
az functionapp create \
  --resource-group <votre-resource-group> \
  --consumption-plan-location westeurope \
  --runtime node \
  --runtime-version 18 \
  --functions-version 4 \
  --name <nom-de-votre-function-app> \
  --storage-account <votre-storage-account>
```

### 3. Déployer la fonction

```bash
func azure functionapp publish <nom-de-votre-function-app>
```

### 4. Récupérer l'URL de la fonction

Après le déploiement, l'URL sera: 
`https://<nom-de-votre-function-app>.azurewebsites.net/api/activity`

## 🔑 Sécurité

La fonction utilise le niveau d'authentification `function`, ce qui nécessite une clé API.

Pour obtenir la clé:

```bash
func azure functionapp list-functions <nom-de-votre-function-app> --show-keys
```

Utilisez la clé dans vos requêtes:
```bash
curl -X POST https://<function-app>.azurewebsites.net/api/activity?code=<votre-cle> \
  -H "Content-Type: application/json" \
  -d '{ ... }'
```

## 📊 Logs et monitoring

Les logs de la fonction sont visibles dans:
- Azure Portal > Function App > Log Stream
- Application Insights (si configuré)

## 🛠️ Structure du projet

```
logger/
├── src/
│   └── functions/
│       └── activityLogger.js    # Fonction principale
├── logs/                         # Dossier des logs (créé automatiquement)
├── host.json                     # Configuration Azure Functions
├── local.settings.json          # Configuration locale
├── package.json                 # Dépendances
└── README.md                    # Ce fichier
```

## 📝 Notes

- Les logs sont stockés localement en mode développement
- En production, il est recommandé d'utiliser Azure Storage ou une base de données
- La fonction est configurée pour Node.js 18+ avec le modèle de programmation v4
