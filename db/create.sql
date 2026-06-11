-- Active le support des clés étrangères (très important dans SQLite)
PRAGMA foreign_keys = ON;

-- 1. Table des Langues
CREATE TABLE IF NOT EXISTS langues (
    id TEXT PRIMARY KEY, -- Ex: 'mg', 'fr', 'en'
    nom_langue TEXT NOT NULL
);

-- 2. Table des Statuts/Kanbans (Contient l'ID, le code couleur et le nom technique)
CREATE TABLE IF NOT EXISTS kanbans (
    id_status INTEGER PRIMARY KEY AUTOINCREMENT,
    nom_technique TEXT NOT NULL, -- Un nom fixe pour votre code (ex: 'NEW', 'IN_PROGRESS')
    couleur_fond TEXT NOT NULL   -- Code couleur (ex: '#FFFFFF' ou 'blue')
);

-- 3. Table de Traduction (Associe un Kanban à une langue et un titre traduit)
CREATE TABLE IF NOT EXISTS kanban_traductions (
    kanban_id INTEGER,
    langue_id TEXT,
    nom_traduit TEXT NOT NULL,
    PRIMARY KEY (kanban_id, langue_id),
    FOREIGN KEY (kanban_id) REFERENCES kanbans(id_status) ON DELETE CASCADE,
    FOREIGN KEY (langue_id) REFERENCES langues(id) ON DELETE CASCADE
);