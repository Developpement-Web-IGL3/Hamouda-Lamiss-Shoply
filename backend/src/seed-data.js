/** Données de démonstration insérées au premier démarrage (base vide). */
const IMG = 'https://images.unsplash.com/';

export const SEED_SHOPS = [
  { id: 1, nom: 'Chic Avenue', description: 'Des pièces élégantes pour tous les jours : robes, sacs et essentiels.', categorie: 'Mode féminine', image: IMG + 'photo-1483985988355-763728e1935b?w=900', ville: 'Tunis' },
  { id: 2, nom: 'Urban Style', description: 'Une sélection streetwear, denim et looks urbains.', categorie: 'Streetwear', image: IMG + 'photo-1529139574466-a303027c1d8b?w=900', ville: 'Tunis' },
  { id: 3, nom: 'Elegance', description: 'Des tenues raffinées et des chaussures pour vos occasions.', categorie: 'Mode élégante', image: IMG + 'photo-1490481651871-ab68de25d43d?w=900', ville: 'Sousse' },
  { id: 4, nom: 'Sportify', description: 'Des vêtements et chaussures pour bouger avec confort.', categorie: 'Sport', image: IMG + 'photo-1517836357463-d25dfeac3438?w=900', ville: 'Tunis' },
  { id: 5, nom: 'Accessory World', description: 'Sacs, montres, lunettes et accessoires pour compléter votre style.', categorie: 'Accessoires', image: IMG + 'photo-1491637639811-60e2756cc1c7?w=900', ville: 'Monastir' }
];

const P = (id, name, description, category, price, photo, sizes, shopId) =>
  ({ id, name, description, category, price, image: photo.startsWith('assets/') ? photo : IMG + photo, sizes, shopId });
const CLOTHES = ['S', 'M', 'L', 'XL'];
const ONE = ['Unique'];

export const SEED_PRODUCTS = [
  P(1, 'T-shirt blanc', 'T-shirt en coton confortable', 'Vêtements', 35, 'photo-1521572163474-6864f9cf17ab?w=500', ['S', 'M', 'L', 'XL', 'XXL'], 1),
  P(2, 'Jean bleu', 'Jean classique pour tous les jours', 'Vêtements', 70, 'photo-1542272604-787c3835535d?w=500', ['36', '38', '40', '42', '44'], 2),
  P(3, 'Robe noire', 'Robe élégante pour les sorties', 'Vêtements', 95, 'assets/robe-noire.webp', CLOTHES, 1),
  P(4, 'Veste en jean', 'Veste moderne et décontractée', 'Vêtements', 110, 'photo-1543076447-215ad9ba6923?w=500', CLOTHES, 2),
  P(5, 'Baskets blanches', 'Baskets confortables et tendance', 'Chaussures', 120, 'photo-1542291026-7eec264c27ff?w=500', ['38', '39', '40', '41', '42', '43'], 4),
  P(6, 'Bottes en cuir', 'Bottes élégantes pour l’hiver', 'Chaussures', 180, 'photo-1608256246200-53e635b5b65f?w=500', ['36', '37', '38', '39', '40', '41'], 3),
  P(7, 'Sandales', 'Sandales légères pour l’été', 'Chaussures', 55, 'photo-1562273138-f46be4ebdf33?w=500', ['36', '37', '38', '39', '40', '41'], 3),
  P(8, 'Sac à main', 'Sac élégant pour femme', 'Accessoires', 85, 'photo-1584917865442-de89df76afd3?w=500', ONE, 1),
  P(9, 'Sac à dos', 'Sac pratique pour les cours', 'Accessoires', 65, 'photo-1553062407-98eeb64c6a62?w=500', ONE, 5),
  P(10, 'Casquette noire', 'Casquette réglable et moderne', 'Accessoires', 25, 'photo-1588850561407-ed78c282e89b?w=500', ONE, 5),
  P(11, 'Montre classique', 'Montre avec bracelet élégant', 'Accessoires', 150, 'photo-1523275335684-37898b6baf30?w=500', ONE, 5),
  P(12, 'Lunettes de soleil', 'Lunettes avec monture moderne', 'Accessoires', 45, 'photo-1511499767150-a48a237f0083?w=500', ONE, 5),
  P(13, 'Sweat-shirt', 'Sweat-shirt doux et confortable', 'Vêtements', 80, 'photo-1556821840-3a63f95609a7?w=500', ['S', 'M', 'L', 'XL', 'XXL'], 2),
  P(14, 'Portefeuille', 'Portefeuille compact et pratique', 'Accessoires', 40, 'photo-1627123424574-724758594e93?w=500', ONE, 5),
  P(15, 'Chaussures de sport', 'Chaussures adaptées au sport', 'Chaussures', 140, 'photo-1552346154-21d32810aba3?w=500', ['38', '39', '40', '41', '42', '43', '44'], 4)
];
