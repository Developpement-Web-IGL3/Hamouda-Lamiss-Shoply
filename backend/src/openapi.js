/** Spécification OpenAPI 3.0 de l'API Shoply (servie sur /openapi.json et affichée par Swagger UI sur /swagger). */

const ref = name => ({ $ref: `#/components/schemas/${name}` });
const json = schema => ({ 'application/json': { schema } });
const err = (description, example) => ({
  description,
  content: { 'application/json': { schema: ref('Error'), example: { message: example } } }
});

const R = {
  400: err('Données invalides (le tableau `errors` détaille les champs en cause).', 'Données invalides.'),
  401: err('Jeton absent, invalide ou expiré.', 'Authentification requise.'),
  403: err('Rôle insuffisant (réservé aux administrateurs).', 'Accès réservé aux administrateurs.'),
  404: id => err(`${id} introuvable.`, `${id} introuvable.`),
  409: m => err('Conflit avec l\'état actuel des données.', m)
};

const secured = [{ bearerAuth: [] }];
const idParam = (name, desc, type = 'integer') => ({
  name: 'id', in: 'path', required: true, description: desc, schema: { type }, example: type === 'integer' ? 1 : 'CMD-LX1ABC12'
});

export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Shoply API',
    version: '1.0.0',
    description:
      'API REST de **Shoply**, une place de marché de mode multi-boutiques.\n\n' +
      '**Authentification** : `POST /api/auth/login` renvoie un jeton JWT. Cliquez sur **Authorize** et collez-le ' +
      '(sans le préfixe « Bearer ») pour tester les routes protégées.\n\n' +
      '**Compte administrateur de démonstration** : `admin@shoply.com` / `admin123` (modifiable via `.env`).\n\n' +
      'Les `PUT` sont des mises à jour partielles : un champ absent conserve sa valeur actuelle.'
  },
  servers: [{ url: '/', description: 'Serveur courant' }],
  tags: [
    { name: 'Auth', description: 'Inscription, connexion et profil du compte connecté' },
    { name: 'Boutiques', description: 'CRUD des boutiques (lecture publique, écriture admin)' },
    { name: 'Produits', description: 'CRUD des produits (lecture publique, écriture admin)' },
    { name: 'Commandes', description: 'Création et suivi des commandes (authentification requise)' },
    { name: 'Système', description: 'Supervision' }
  ],
  paths: {
    '/api/health': {
      get: {
        tags: ['Système'], summary: 'État de l\'API',
        description: 'Retourne `ok` si l\'API et la base de données répondent. Utilisé par le healthcheck Docker.',
        responses: { 200: { description: 'API opérationnelle', content: json({ type: 'object', properties: { status: { type: 'string', example: 'ok' } } }) } }
      }
    },

    '/api/auth/register': {
      post: {
        tags: ['Auth'], summary: 'Créer un compte client',
        description: 'Crée un compte avec le rôle `client` et le connecte immédiatement (un jeton est renvoyé).',
        requestBody: { required: true, content: json(ref('RegisterRequest')) },
        responses: { 201: { description: 'Compte créé', content: json(ref('AuthResponse')) }, 400: R[400], 409: R[409]('Cette adresse e-mail possède déjà un compte.') }
      }
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'], summary: 'Se connecter',
        description: 'Vérifie l\'e-mail et le mot de passe et renvoie un jeton JWT valable 8 h. Après 10 échecs consécutifs (même IP et même e-mail), la connexion est bloquée 15 minutes.',
        requestBody: { required: true, content: json(ref('LoginRequest')) },
        responses: {
          200: { description: 'Connexion réussie', content: json(ref('AuthResponse')) }, 400: R[400],
          401: err('E-mail ou mot de passe incorrect.', 'E-mail ou mot de passe incorrect.'),
          429: err('Trop de tentatives échouées.', 'Trop de tentatives. Réessayez dans quelques minutes.')
        }
      }
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'], summary: 'Profil du compte connecté', security: secured,
        description: 'Retourne le profil associé au jeton (jamais le mot de passe). Sert à restaurer la session au chargement de l\'application.',
        responses: { 200: { description: 'Profil', content: json(ref('User')) }, 401: R[401] }
      },
      put: {
        tags: ['Auth'], summary: 'Modifier mon profil', security: secured,
        description: 'Met à jour nom, prénom, âge et téléphone. L\'e-mail et le rôle ne sont pas modifiables.',
        requestBody: { required: true, content: json(ref('ProfileUpdate')) },
        responses: { 200: { description: 'Profil mis à jour', content: json(ref('User')) }, 400: R[400], 401: R[401] }
      }
    },
    '/api/auth/password': {
      put: {
        tags: ['Auth'], summary: 'Changer mon mot de passe', security: secured,
        description: 'Exige l\'ancien mot de passe. Renvoie 400 (et non 401) s\'il est faux, pour ne pas déconnecter l\'utilisateur.',
        requestBody: { required: true, content: json(ref('PasswordChange')) },
        responses: { 204: { description: 'Mot de passe modifié' }, 400: R[400], 401: R[401] }
      }
    },

    '/api/shops': {
      get: {
        tags: ['Boutiques'], summary: 'Lister les boutiques',
        description: 'Retourne toutes les boutiques, actives ou non (le champ `actif` permet de filtrer côté client).',
        responses: { 200: { description: 'Liste des boutiques', content: json({ type: 'array', items: ref('Shop') }) } }
      },
      post: {
        tags: ['Boutiques'], summary: 'Créer une boutique', security: secured, description: 'Réservé aux administrateurs.',
        requestBody: { required: true, content: json(ref('ShopInput')) },
        responses: { 201: { description: 'Boutique créée', content: json(ref('Shop')) }, 400: R[400], 401: R[401], 403: R[403] }
      }
    },
    '/api/shops/{id}': {
      parameters: [idParam('id', 'Identifiant de la boutique')],
      get: {
        tags: ['Boutiques'], summary: 'Détail d\'une boutique', description: 'Retourne une boutique par son identifiant.',
        responses: { 200: { description: 'La boutique', content: json(ref('Shop')) }, 400: R[400], 404: R[404]('Boutique') }
      },
      put: {
        tags: ['Boutiques'], summary: 'Modifier une boutique', security: secured,
        description: 'Réservé aux administrateurs. Mise à jour partielle : les champs absents sont conservés. Mettre `actif` à `false` masque la boutique et ses produits aux clients.',
        requestBody: { required: true, content: json(ref('ShopInput')) },
        responses: { 200: { description: 'Boutique modifiée', content: json(ref('Shop')) }, 400: R[400], 401: R[401], 403: R[403], 404: R[404]('Boutique') }
      },
      delete: {
        tags: ['Boutiques'], summary: 'Supprimer une boutique', security: secured,
        description: 'Réservé aux administrateurs. Refusé (409) tant que la boutique contient des produits.',
        responses: { 204: { description: 'Boutique supprimée' }, 401: R[401], 403: R[403], 404: R[404]('Boutique'), 409: R[409]('Cette boutique contient 3 produit(s) : supprimez-les ou désactivez la boutique.') }
      }
    },

    '/api/products': {
      get: {
        tags: ['Produits'], summary: 'Lister les produits',
        description: 'Retourne les produits, avec filtres optionnels combinables.',
        parameters: [
          { name: 'shopId', in: 'query', description: 'Ne garder que les produits de cette boutique', schema: { type: 'integer' } },
          { name: 'category', in: 'query', description: 'Catégorie exacte (Vêtements, Chaussures, Accessoires…)', schema: { type: 'string' } },
          { name: 'q', in: 'query', description: 'Recherche dans le nom et la description', schema: { type: 'string' } }
        ],
        responses: { 200: { description: 'Liste des produits', content: json({ type: 'array', items: ref('Product') }) }, 400: R[400] }
      },
      post: {
        tags: ['Produits'], summary: 'Créer un produit', security: secured,
        description: 'Réservé aux administrateurs. La boutique (`shopId`) doit exister. Sans tailles, `["Unique"]` est appliqué.',
        requestBody: { required: true, content: json(ref('ProductInput')) },
        responses: { 201: { description: 'Produit créé', content: json(ref('Product')) }, 400: R[400], 401: R[401], 403: R[403] }
      }
    },
    '/api/products/{id}': {
      parameters: [idParam('id', 'Identifiant du produit')],
      get: {
        tags: ['Produits'], summary: 'Détail d\'un produit', description: 'Retourne un produit par son identifiant.',
        responses: { 200: { description: 'Le produit', content: json(ref('Product')) }, 400: R[400], 404: R[404]('Produit') }
      },
      put: {
        tags: ['Produits'], summary: 'Modifier un produit', security: secured,
        description: 'Réservé aux administrateurs. Mise à jour partielle : les champs absents sont conservés.',
        requestBody: { required: true, content: json(ref('ProductInput')) },
        responses: { 200: { description: 'Produit modifié', content: json(ref('Product')) }, 400: R[400], 401: R[401], 403: R[403], 404: R[404]('Produit') }
      },
      delete: {
        tags: ['Produits'], summary: 'Supprimer un produit', security: secured,
        description: 'Réservé aux administrateurs. L\'historique des commandes n\'est pas affecté (chaque commande garde une copie du produit).',
        responses: { 204: { description: 'Produit supprimé' }, 401: R[401], 403: R[403], 404: R[404]('Produit') }
      }
    },

    '/api/orders': {
      get: {
        tags: ['Commandes'], summary: 'Lister les commandes', security: secured,
        description: 'Un **client** reçoit uniquement ses commandes ; un **administrateur** reçoit toutes les commandes. Tri : plus récentes d\'abord.',
        responses: { 200: { description: 'Liste des commandes', content: json({ type: 'array', items: ref('Order') }) }, 401: R[401] }
      },
      post: {
        tags: ['Commandes'], summary: 'Passer une commande', security: secured,
        description: 'Crée une commande « Confirmée » pour l\'utilisateur connecté. Le **prix est lu en base** (jamais fourni par le client) ; la taille doit exister pour le produit, la quantité est limitée à 10 par ligne, et la boutique du produit doit être active.',
        requestBody: { required: true, content: json(ref('OrderInput')) },
        responses: { 201: { description: 'Commande créée', content: json(ref('Order')) }, 400: R[400], 401: R[401] }
      }
    },
    '/api/orders/{id}': {
      parameters: [idParam('id', 'Numéro de commande', 'string')],
      get: {
        tags: ['Commandes'], summary: 'Détail d\'une commande', security: secured,
        description: 'Un client ne peut consulter que ses propres commandes (404 sinon).',
        responses: { 200: { description: 'La commande', content: json(ref('Order')) }, 401: R[401], 404: R[404]('Commande') }
      },
      delete: {
        tags: ['Commandes'], summary: 'Supprimer une commande', security: secured, description: 'Réservé aux administrateurs.',
        responses: { 204: { description: 'Commande supprimée' }, 401: R[401], 403: R[403], 404: R[404]('Commande') }
      }
    },
    '/api/orders/{id}/status': {
      parameters: [idParam('id', 'Numéro de commande', 'string')],
      patch: {
        tags: ['Commandes'], summary: 'Changer le statut d\'une commande', security: secured,
        description: 'Un **administrateur** peut définir n\'importe quel statut. Un **client** peut seulement passer sa propre commande de « Confirmée » à « Annulée ».',
        requestBody: { required: true, content: json({ type: 'object', required: ['statut'], properties: { statut: ref('OrderStatus') } }) },
        responses: {
          200: { description: 'Commande mise à jour', content: json(ref('Order')) }, 400: R[400], 401: R[401],
          403: err('Un client ne peut qu\'annuler.', 'Vous pouvez uniquement annuler votre commande.'),
          404: R[404]('Commande'), 409: R[409]('Cette commande ne peut plus être annulée.')
        }
      }
    }
  },
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Jeton obtenu via POST /api/auth/login' } },
    schemas: {
      Error: {
        type: 'object', required: ['message'],
        properties: {
          message: { type: 'string', example: 'Données invalides.' },
          errors: { type: 'array', items: { type: 'object', properties: { field: { type: 'string', example: 'price' }, message: { type: 'string', example: 'Prix strictement positif attendu.' } } } }
        }
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 2 }, nom: { type: 'string', example: 'Ben Ali' }, prenom: { type: 'string', example: 'Sarra' },
          age: { type: 'integer', nullable: true, example: 24 }, email: { type: 'string', format: 'email', example: 'sarra@example.tn' },
          telephone: { type: 'integer', nullable: true, example: 22123456 }, role: { type: 'string', enum: ['admin', 'client'] }
        }
      },
      RegisterRequest: {
        type: 'object', required: ['nom', 'prenom', 'email', 'password'],
        properties: {
          nom: { type: 'string', maxLength: 60, example: 'Ben Ali' }, prenom: { type: 'string', maxLength: 60, example: 'Sarra' },
          age: { type: 'integer', minimum: 5, maximum: 120, nullable: true, example: 24 },
          email: { type: 'string', format: 'email', example: 'sarra@example.tn' },
          password: { type: 'string', format: 'password', minLength: 6, example: 'secret123' },
          telephone: { type: 'integer', nullable: true, example: 22123456 }
        }
      },
      LoginRequest: {
        type: 'object', required: ['email', 'password'],
        properties: { email: { type: 'string', format: 'email', example: 'admin@shoply.com' }, password: { type: 'string', format: 'password', example: 'admin123' } }
      },
      AuthResponse: {
        type: 'object', properties: { token: { type: 'string', description: 'Jeton JWT (HS256)', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…' }, user: ref('User') }
      },
      ProfileUpdate: {
        type: 'object',
        properties: { nom: { type: 'string' }, prenom: { type: 'string' }, age: { type: 'integer', nullable: true }, telephone: { type: 'integer', nullable: true } }
      },
      PasswordChange: {
        type: 'object', required: ['oldPassword', 'newPassword'],
        properties: { oldPassword: { type: 'string', format: 'password' }, newPassword: { type: 'string', format: 'password', minLength: 6 } }
      },
      Shop: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 }, nom: { type: 'string', example: 'Chic Avenue' },
          description: { type: 'string', example: 'Des pièces élégantes pour tous les jours.' }, categorie: { type: 'string', example: 'Mode féminine' },
          image: { type: 'string', example: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=900' },
          ville: { type: 'string', example: 'Tunis' }, actif: { type: 'boolean', example: true }
        }
      },
      ShopInput: {
        type: 'object', required: ['nom', 'categorie', 'image', 'ville'],
        properties: {
          nom: { type: 'string', minLength: 2, maxLength: 80, example: 'Chic Avenue' }, description: { type: 'string', maxLength: 600 },
          categorie: { type: 'string', example: 'Mode féminine' }, image: { type: 'string', description: 'URL http(s) ou chemin `assets/…`', example: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=900' },
          ville: { type: 'string', example: 'Tunis' }, actif: { type: 'boolean', default: true }
        }
      },
      Product: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 }, name: { type: 'string', example: 'T-shirt blanc' }, description: { type: 'string', example: 'T-shirt en coton confortable' },
          category: { type: 'string', example: 'Vêtements' }, price: { type: 'number', format: 'double', example: 35 },
          image: { type: 'string', example: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=500' },
          sizes: { type: 'array', items: { type: 'string' }, example: ['S', 'M', 'L'] }, shopId: { type: 'integer', example: 1 }
        }
      },
      ProductInput: {
        type: 'object', required: ['name', 'category', 'price', 'image', 'shopId'],
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 80, example: 'Veste en lin' }, description: { type: 'string', maxLength: 1000 },
          category: { type: 'string', example: 'Vêtements' }, price: { type: 'number', exclusiveMinimum: true, minimum: 0, example: 89.9 },
          image: { type: 'string', example: 'https://images.unsplash.com/photo-1543076447-215ad9ba6923?w=500' },
          sizes: { type: 'array', maxItems: 20, items: { type: 'string' }, example: ['S', 'M', 'L'] }, shopId: { type: 'integer', example: 2 }
        }
      },
      OrderStatus: { type: 'string', enum: ['Confirmée', 'Expédiée', 'Livrée', 'Annulée'] },
      OrderInput: {
        type: 'object', required: ['articles', 'livraison'],
        properties: {
          articles: {
            type: 'array', minItems: 1, maxItems: 50,
            items: { type: 'object', required: ['productId', 'taille', 'qte'], properties: { productId: { type: 'integer', example: 1 }, taille: { type: 'string', example: 'M' }, qte: { type: 'integer', minimum: 1, maximum: 10, example: 2 } } }
          },
          mode: { type: 'string', enum: ['livraison', 'carte'], default: 'livraison', description: 'Mode de paiement (démonstration : aucun paiement réel)' },
          livraison: {
            type: 'object', required: ['nom', 'adresse', 'ville', 'telephone'],
            properties: { nom: { type: 'string', example: 'Sarra Ben Ali' }, adresse: { type: 'string', example: '12 rue de la Liberté' }, ville: { type: 'string', example: 'Tunis' }, telephone: { type: 'string', example: '22123456' } }
          }
        }
      },
      Order: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'CMD-LX1ABC12' }, date: { type: 'string', format: 'date-time' },
          articles: { type: 'array', items: { type: 'object', properties: { product: ref('Product'), taille: { type: 'string', example: 'M' }, qte: { type: 'integer', example: 2 } } }, description: 'Copie du produit au moment de la commande' },
          total: { type: 'number', example: 70 }, statut: ref('OrderStatus'), client: { type: 'string', example: 'Sarra Ben Ali' },
          userEmail: { type: 'string', example: 'sarra@example.tn' }, mode: { type: 'string', enum: ['livraison', 'carte'] },
          livraison: { type: 'object', properties: { nom: { type: 'string' }, adresse: { type: 'string' }, ville: { type: 'string' }, telephone: { type: 'string' } } }
        }
      }
    }
  }
};
