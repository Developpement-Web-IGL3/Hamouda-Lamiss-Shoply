import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { hashPassword } from './security.js';
import { SEED_PRODUCTS, SEED_SHOPS } from './seed-data.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL UNIQUE,
  nom           TEXT NOT NULL,
  prenom        TEXT NOT NULL,
  age           INTEGER,
  telephone     INTEGER,
  role          TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('admin', 'client')),
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);
CREATE TABLE IF NOT EXISTS shops (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  nom         TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  categorie   TEXT NOT NULL,
  image       TEXT NOT NULL,
  ville       TEXT NOT NULL,
  actif       INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS products (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category    TEXT NOT NULL,
  price       REAL NOT NULL CHECK (price > 0),
  image       TEXT NOT NULL,
  sizes       TEXT NOT NULL,
  shop_id     INTEGER NOT NULL REFERENCES shops(id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_products_shop ON products(shop_id);
CREATE TABLE IF NOT EXISTS orders (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  user_email TEXT NOT NULL,
  client     TEXT NOT NULL,
  date       TEXT NOT NULL,
  total      REAL NOT NULL,
  statut     TEXT NOT NULL,
  mode       TEXT NOT NULL,
  livraison  TEXT NOT NULL,
  articles   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
`;

/** Ouvre (et crée si besoin) la base SQLite, applique le schéma et insère les données de démonstration. */
export function openDatabase(config) {
  if (config.dbPath !== ':memory:') mkdirSync(dirname(config.dbPath), { recursive: true });
  const db = new DatabaseSync(config.dbPath);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);
  seed(db, config);
  return db;
}

function seed(db, config) {
  const admin = db.prepare('SELECT id FROM users WHERE email = ?').get(config.adminEmail);
  if (!admin) {
    db.prepare('INSERT INTO users (email, nom, prenom, role, password_hash) VALUES (?, ?, ?, ?, ?)')
      .run(config.adminEmail, 'Admin', 'Shoply', 'admin', hashPassword(config.adminPassword));
  }
  if (db.prepare('SELECT COUNT(*) AS n FROM shops').get().n === 0) {
    const insShop = db.prepare('INSERT INTO shops (id, nom, description, categorie, image, ville, actif) VALUES (?, ?, ?, ?, ?, ?, 1)');
    const insProd = db.prepare('INSERT INTO products (id, name, description, category, price, image, sizes, shop_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    db.exec('BEGIN');
    try {
      for (const s of SEED_SHOPS) insShop.run(s.id, s.nom, s.description, s.categorie, s.image, s.ville);
      for (const p of SEED_PRODUCTS) insProd.run(p.id, p.name, p.description, p.category, p.price, p.image, JSON.stringify(p.sizes), p.shopId);
      db.exec('COMMIT');
    } catch (e) { db.exec('ROLLBACK'); throw e; }
  }
}

/* ---------- Conversions ligne SQL → objet exposé par l'API ---------- */

export const toUser = r => ({
  id: r.id, nom: r.nom, prenom: r.prenom, age: r.age ?? null, email: r.email, telephone: r.telephone ?? null, role: r.role
});
export const toShop = r => ({
  id: r.id, nom: r.nom, description: r.description, categorie: r.categorie, image: r.image, ville: r.ville, actif: !!r.actif
});
export const toProduct = r => ({
  id: r.id, name: r.name, description: r.description, category: r.category, price: r.price,
  image: r.image, sizes: JSON.parse(r.sizes), shopId: r.shop_id
});
export const toOrder = r => ({
  id: r.id, date: r.date, articles: JSON.parse(r.articles), total: r.total, statut: r.statut,
  client: r.client, userEmail: r.user_email, livraison: JSON.parse(r.livraison), mode: r.mode
});
