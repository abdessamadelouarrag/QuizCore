# QuizCore

API REST de gestion des évaluations pédagogiques, développée pour le sprint 4 de YouCode Safi avec **NestJS, TypeScript, MongoDB et Mongoose**.

Le formateur crée une classe, invite des apprenants et publie un quiz. Chaque membre peut soumettre une seule tentative. QuizCore corrige les QCM automatiquement et attend la notation de toutes les réponses libres avant de publier le résultat final.

[Installation](#installation) · [Démonstration Postman](#démonstration-postman) · [Routes](#routes) · [Architecture](#architecture) · [Dépannage](#dépannage)

## Installation

Prévoir Node.js 24 avec npm et une instance MongoDB accessible. Pour la démonstration, utiliser une base de développement et deux comptes distincts.

### 1. Installer les dépendances

Depuis un nouveau terminal, cloner le dépôt puis installer les versions du fichier `package-lock.json`.

```bash
git clone https://github.com/abdessamadelouarrag/QuizCore.git
cd QuizCore
npm ci
```

Si le dépôt est déjà ouvert, exécuter uniquement `npm ci` à la racine.

### 2. Configurer l’environnement

Pour une **première installation**, cette commande crée `.env` à partir de [`.env.example`](.env.example) et ajoute une clé JWT aléatoire. Elle refuse d’écraser un fichier existant.

```bash
node -e "const fs = require('node:fs'); const key = require('node:crypto').randomBytes(32).toString('hex'); fs.writeFileSync('.env', fs.readFileSync('.env.example', 'utf8').replace('JWT_SECRET=', 'JWT_SECRET=' + key), { flag: 'wx' })"
```

Si `.env` existe déjà, vérifier les variables ci-dessous.

| Variable | Valeur locale ou usage |
| --- | --- |
| `PORT` | `3000` par défaut |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/quizcore` |
| `JWT_SECRET` | Clé secrète utilisée pour signer et vérifier les jetons. Obligatoire au démarrage. |
| `GROQ_API_KEY` | Facultative. Clé Groq pour générer un quiz ou suggérer une note. |

Garder les valeurs confidentielles dans `.env`, ignoré par Git. Une modification de `JWT_SECRET` invalide les jetons précédents.

### 3. Démarrer l’API

Démarrer MongoDB, puis lancer le serveur avec rechargement automatique.

```bash
npm run start:dev
```

L’API écoute par défaut sur `http://localhost:3000`. Pour vérifier le démarrage, envoyer `GET /classes` sans jeton. La réponse attendue est **401 Unauthorized**. La racine `GET /` renvoie **404**.

## Démarrage rapide avec Swagger

Ouvrir [Swagger UI](http://localhost:3000/docs) ou importer [OpenAPI](http://localhost:3000/docs-json) dans Postman. Exécuter `POST /auth/login`, puis coller uniquement la valeur de `token` dans **Authorize**. Vérifier le rôle avec `GET /auth/me`. Pour se déconnecter, supprimer le jeton côté client. Un JWT déjà émis reste valide pendant sa durée de vie.

Sur **une base locale de démonstration** avec un serveur accessible uniquement en local, lancer `npm run seed` avant de démarrer le serveur. Le script compile et crée des comptes de test avec le mot de passe commun `Demo-Quiz-2026`. Il ne vide aucune collection et s’arrête si une adresse de démonstration existe déjà.

| Compte local | Point de départ |
| --- | --- |
| `sara@quizcore.test` | Formatrice propriétaire du quiz publié |
| `omar@quizcore.test` | Membre, prêt pour l’étape 4 ci-dessous |
| `lina@quizcore.test` | Invitation en attente à accepter ou refuser |

Les identifiants s’affichent dans le terminal. On peut aussi les retrouver avec `GET /classes`, puis `GET /classes/:classId/quizzes`. Le parcours suivant permet de tout créer manuellement avec deux autres comptes.

## Démonstration Postman

Ce scénario permet d’obtenir **8/10, soit 80 %**, avec un QCM à choix multiples et une réponse libre.

Dans un environnement Postman, définir `url` sur `http://localhost:3000`, sans barre oblique finale. Pour les requêtes avec un corps, choisir **Body → raw → JSON**. Les exemples utilisent des comptes fictifs à créer localement.

### 1. Créer les comptes et récupérer les jetons

Envoyer deux requêtes **POST** `{{url}}/auth/register`, une par compte, avec **No Auth**.

```json
{
  "name": "Sara",
  "email": "sara@example.com",
  "password": "Demo-Sara-2026",
  "role": "Formateur"
}
```

```json
{
  "name": "Omar",
  "email": "omar@example.com",
  "password": "Demo-Omar-2026",
  "role": "Apprenant"
}
```

Envoyer ensuite **POST** `{{url}}/auth/login` pour chaque compte avec uniquement `email` et `password`.

```json
{
  "email": "sara@example.com",
  "password": "Demo-Sara-2026"
}
```

Copier le champ `token` de chaque réponse dans une variable distincte. Dans **Authorization → Bearer Token**, saisir `{{tokenFormateur}}` pour Sara ou `{{tokenApprenant}}` pour Omar. Chaque jeton expire après 24 heures.

### 2. Inscrire Omar dans la classe de Sara

| Compte | Requête | Corps JSON | À retenir |
| --- | --- | --- | --- |
| Sara | `POST {{url}}/classes` | `{"name":"NestJS débutant"}` | Enregistrer `_id` dans `classId`. Le serveur génère le code de classe. |
| Sara | `POST {{url}}/classes/{{classId}}/invitations` | `{"email":"omar@example.com"}` | Enregistrer `_id` dans `invitationId`. |
| Omar | `GET {{url}}/invitations/me` | Aucun | Vérifier que l’invitation est `pending`. |
| Omar | `PATCH {{url}}/invitations/{{invitationId}}/respond` | `{"decision":"accept"}` | Le statut passe à `accepted`. |
| Omar | `GET {{url}}/classes` | Aucun | La classe apparaît dans la liste. |

Les invitations restent dans l’application. Le destinataire peut aussi répondre avec `{"decision":"decline"}`. Le statut passe alors à `declined` et l’apprenant ne rejoint pas la classe.

### 3. Créer le brouillon et ses questions

Avec le jeton de **Sara**, envoyer **POST** `{{url}}/classes/{{classId}}/quizzes` et enregistrer le champ `_id` dans `quizId`.

```json
{
  "title": "Les bases de NestJS",
  "description": "Deux questions sur le traitement des requêtes HTTP."
}
```

Envoyer ensuite deux requêtes **POST** `{{url}}/quizzes/{{quizId}}/questions`.

**QCM sur 4 points** — Enregistrer l’identifiant de la question dans `qcmId`.

```json
{
  "statement": "Quels décorateurs déclarent une route HTTP dans NestJS ?",
  "type": "multiple",
  "points": 4,
  "options": [
    { "text": "@Get()", "isCorrect": true },
    { "text": "@Injectable()", "isCorrect": false },
    { "text": "@Post()", "isCorrect": true }
  ]
}
```

**Réponse libre sur 6 points** — Enregistrer l’identifiant de la question dans `explainId`.

```json
{
  "statement": "Explique le rôle du contrôleur et celui du service.",
  "type": "explain",
  "points": 6,
  "gradingInstructions": "3 points pour le rôle HTTP du contrôleur et 3 pour la logique métier du service."
}
```

Publier avec **POST** `{{url}}/quizzes/{{quizId}}/publish`, sans corps. La publication exige au moins une question et fige le contenu.

### 4. Soumettre une tentative

Avec le jeton d’**Omar**, envoyer **GET** `{{url}}/quizzes/{{quizId}}`. La réponse masque `isCorrect` et `gradingInstructions`. Dans la question QCM, relever les `_id` des options `@Get()` et `@Post()` et les enregistrer dans `getOptionId` et `postOptionId`.

Envoyer **POST** `{{url}}/quizzes/{{quizId}}/attempts`.

```json
{
  "answers": [
    {
      "questionId": "{{qcmId}}",
      "selectedOptionIds": ["{{getOptionId}}", "{{postOptionId}}"]
    },
    {
      "questionId": "{{explainId}}",
      "text": "Le contrôleur reçoit la requête HTTP et appelle le service qui effectue le traitement."
    }
  ]
}
```

Enregistrer le champ `_id` de la tentative dans `attemptId`. Le statut est `pending_grading`. La tentative ne figure pas encore dans les résultats finaux. Pour refaire la démonstration avec le même compte, créer un nouveau quiz.

### 5. Corriger et consulter le résultat

**Sara** retrouve les copies avec `GET {{url}}/quizzes/{{quizId}}/attempts`. Pour noter la réponse libre, envoyer la requête suivante.

```http
PATCH {{url}}/quizzes/{{quizId}}/attempts/{{attemptId}}/questions/{{explainId}}/grade
```

```json
{
  "score": 4,
  "comment": "Le rôle HTTP est clair. Précise quelles règles métier le service applique."
}
```

**Omar** consulte **GET** `{{url}}/attempts/me/results`. Pour cette tentative, les champs attendus sont les suivants.

```json
{
  "status": "final",
  "totalScore": 8,
  "maximumScore": 10,
  "percentage": 80
}
```

**Sara** peut ensuite clôturer le quiz avec `POST {{url}}/quizzes/{{quizId}}/close`. La clôture bloque les nouvelles soumissions.

## Routes

Les chemins sont relatifs à l’URL de base. Remplacer les paramètres commençant par `:` par les identifiants MongoDB correspondants. Toutes les routes sauf l’inscription et la connexion exigent un jeton Bearer.

### Comptes, classes et invitations

| Méthode | Chemin | Accès et action |
| --- | --- | --- |
| POST | `/auth/register` | Public. Créer un compte avec un e-mail unique et un mot de passe de 6 caractères minimum |
| POST | `/auth/login` | Public. Obtenir un JWT |
| GET | `/auth/me` | Profil courant sans mot de passe |
| POST | `/classes` | Formateur. Créer une classe |
| GET | `/classes` | Lister ses classes comme propriétaire ou membre |
| GET | `/classes/:id` | Propriétaire ou membre. Liste des membres réservée au propriétaire |
| PATCH | `/classes/:id` | Propriétaire. Modifier le nom ou la description |
| POST | `/classes/:classId/invitations` | Propriétaire. Inviter un apprenant existant par son e-mail |
| GET | `/classes/:classId/invitations` | Propriétaire. Consulter les invitations envoyées et leurs statuts |
| GET | `/invitations/me` | Apprenant. Consulter ses invitations reçues |
| PATCH | `/invitations/:id/respond` | Destinataire. Accepter ou refuser une demande en attente |

### Quiz et questions

Le formateur propriétaire gère le contenu. L’apprenant membre consulte les quiz publiés de sa classe. Le cycle de vie est `brouillon` → `publie` → `cloture`.

| Méthode | Chemin | Action |
| --- | --- | --- |
| POST | `/classes/:classId/quizzes` | Créer un brouillon |
| GET | `/classes/:classId/quizzes` | Lister les quiz accessibles selon le rôle |
| GET | `/quizzes/:id` | Consulter le quiz et ses questions selon le rôle |
| PATCH | `/quizzes/:id` | Modifier le titre ou la description du brouillon |
| POST | `/quizzes/:id/publish` | Publier le brouillon |
| POST | `/quizzes/:id/close` | Clôturer le quiz publié |
| POST | `/quizzes/:quizId/questions` | Ajouter une question au brouillon |
| GET | `/quizzes/:quizId/questions` | Consulter les questions avec leur corrigé en tant que propriétaire |
| PATCH | `/quizzes/:quizId/questions/:questionId` | Modifier une question du brouillon |
| DELETE | `/quizzes/:quizId/questions/:questionId` | Retirer une question du brouillon |

### Tentatives et notes

| Méthode | Chemin | Accès et action |
| --- | --- | --- |
| POST | `/quizzes/:quizId/attempts` | Apprenant membre. Répondre une fois à chaque question du quiz publié |
| GET | `/quizzes/:quizId/attempts` | Formateur propriétaire. Consulter les copies |
| PATCH | `/quizzes/:quizId/attempts/:attemptId/questions/:questionId/grade` | Formateur propriétaire. Noter une réponse libre une seule fois |
| GET | `/attempts/me/results` | Apprenant. Consulter uniquement ses résultats finalisés |

Chaque question vaut au moins 0,01 point. Un QCM contient au moins deux propositions distinctes.

- **`single`** exige une seule bonne proposition et une seule sélection.
- **`multiple`** attribue tous les points si la sélection correspond exactement aux bonnes propositions, dans n’importe quel ordre. Un choix manquant ou en trop donne zéro.
- **`explain`** attend un texte non vide. Le formateur attribue une note entre zéro et le barème inclus, avec un commentaire facultatif. Une note de zéro compte comme une correction.

Un quiz composé uniquement de QCM est corrigé dès la soumission. Pour un quiz mixte, le pourcentage est calculé après la dernière correction, en divisant le total obtenu par le total possible puis en multipliant par 100.

### Assistance IA du formateur

**POST /ai/generate-quiz** prend le corps suivant. Remplacer la variable Postman par un identifiant de classe du formateur pour enregistrer le brouillon. Supprimer le champ classId pour obtenir un aperçu. La publication reste manuelle.

```json
{
  "theme": "Les bases de NestJS",
  "numberOfQuestions": 3,
  "type": "mixed",
  "classId": "{{classId}}"
}
```

Choisir de 1 à 20 questions et un type parmi `single`, `multiple`, `explain`, `mixed`. Le modèle Groq `openai/gpt-oss-20b` reçoit le thème. Les QCM générés ont quatre propositions et les questions valent de 1 à 5 points. Vérifier leur exactitude avant publication.

**POST /ai/quizzes/:quizId/attempts/:attemptId/questions/:questionId/suggest-grade** ne prend aucun corps. Cette action envoie à Groq la question, le barème, les consignes et le texte de la réponse libre. Utiliser uniquement des copies autorisées et anonymisées. Relire la suggestion, modifier éventuellement `score` et `comment`, puis envoyer ces champs à la route PATCH de correction. La suggestion seule ne change aucune note.

Une clé absente donne 503 sur les routes IA. Un échec Groq ou une réponse invalide donne 502. Le parcours manuel reste disponible.

## Architecture

[`main.ts`](src/main.ts) configure le serveur et le `ValidationPipe` global. [`AppModule`](src/app.module.ts) connecte MongoDB et charge les modules. Pour une route protégée, le [guard JWT](src/auth/guards/jwt-auth.guard.ts) identifie l’utilisateur. Le contrôleur reçoit les données validées, puis le service vérifie les droits et applique les règles métier.

| Module | Responsabilité |
| --- | --- |
| [Users](src/users/) | Comptes, recherche par e-mail et identifiant |
| [Auth](src/auth/) | Inscription, hachage bcrypt, connexion et JWT |
| [Classes](src/classes/) | Propriété des classes et liste des membres |
| [Invitations](src/invitations/) | Demandes internes et ajout des membres après acceptation |
| [Quizzes](src/quizzes/) | Cycle de vie des quiz, questions, tentatives et correction |
| [AI](src/ai/) | Génération et aide à la correction via Groq |

Les questions et les tentatives ont leurs propres collections MongoDB. Les options sont intégrées à chaque question et les réponses à chaque tentative.

```mermaid
classDiagram
    class User {
      ObjectId _id
      string name
      string email
      string password
      Role role
    }
    class Classroom {
      ObjectId _id
      string name
      string description
      string code
      string formateur
      ObjectId[] members
    }
    class Invitation {
      ObjectId _id
      ObjectId classroom
      ObjectId student
      InvitationStatus status
    }
    class Quiz {
      ObjectId _id
      string classroom
      string formateur
      string title
      string description
      QuizStatus status
    }
    class Question {
      ObjectId _id
      ObjectId quiz
      string statement
      QuestionType type
      number points
      string gradingInstructions
    }
    class QuestionOption {
      ObjectId _id
      string text
      boolean isCorrect
    }
    class Attempt {
      ObjectId _id
      ObjectId quiz
      string student
      AttemptStatus status
      number totalScore
      number maximumScore
      number percentage
    }
    class AttemptAnswer {
      ObjectId question
      ObjectId[] selectedOptionIds
      string text
      number score
      string comment
    }
    User "1" -- "0..*" Classroom : enseigne
    User "0..*" -- "0..*" Classroom : rejoint
    Classroom "1" -- "0..*" Invitation : concerne
    User "1" -- "0..*" Invitation : reçoit
    Classroom "1" -- "0..*" Quiz : contient
    User "1" -- "0..*" Quiz : crée
    Quiz "1" -- "0..*" Question : regroupe
    Question "1" *-- "0..*" QuestionOption : options
    Quiz "1" -- "0..*" Attempt : évalue
    User "1" -- "0..*" Attempt : soumet
    Attempt "1" *-- "1..*" AttemptAnswer : answers
    Question "1" -- "0..*" AttemptAnswer : concerne
```

## Commandes de développement

| Commande | Usage |
| --- | --- |
| `npm run start:dev` | Démarrer avec surveillance des fichiers |
| `npm run build` | Compiler le projet dans `dist/` |
| `npm run start:prod` | Exécuter la version compilée |
| `npm run lint` | Analyser le code avec Oxlint |
| `npm test` | Lancer les tests unitaires Vitest |
| `npm run test:e2e` | Lancer la suite d’intégration |

Les tests HTTP utilisent MongoDB local sur le port 27017 dans une base temporaire au nom aléatoire, supprimée après le test. Groq est simulé.

## Dépannage

| Symptôme | Vérification |
| --- | --- |
| `EADDRINUSE` | Arrêter le deuxième serveur ou modifier `PORT` et l’URL Postman. |
| Échec de connexion à MongoDB | Vérifier que MongoDB est démarré et accessible à l’adresse `MONGO_URI`. |
| `400 Bad Request` | Vérifier les types, les champs obligatoires et les propriétés supplémentaires. Le serveur rejette les champs absents du DTO. |
| `401 Unauthorized` | Vérifier la présence et la validité du jeton Bearer. |
| `403 Forbidden` | Vérifier si la requête exige un formateur ou un apprenant. |
| `404 Pending invitation not found` | Vérifier l’identifiant de l’invitation, son statut `pending` et le compte destinataire. |
| `409 Conflict` | Vérifier si l’e-mail, l’invitation en attente, la tentative ou la correction existe déjà. |
