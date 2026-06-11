-- ==========================================
-- 1. ENREGISTREMENT DES LANGUES
-- ==========================================
INSERT INTO langues (id, nom_langue) VALUES 
('mg', 'Malgache'),
('fr', 'Français'),
('en', 'Anglais');

-- ==========================================
-- 2. ENREGISTREMENT DES KANBANS (ID de statut & Couleurs)
-- ==========================================
-- On insère les statuts avec une couleur de fond d'exemple (Code Hexadécimal)
INSERT INTO kanbans (id_status, nom_technique, couleur_fond) VALUES 
(1, 'TODO', '#E3F2FD'),        -- Bleu très clair
(2, 'DOING', '#FFF3E0'),       -- Orange très clair
(3, 'DONE', '#E8F5E9');        -- Vert très clair

UPDATE kanbans SET couleur_fond = '#E3F2FD' WHERE nom_technique = 'TODO';
UPDATE kanbans SET couleur_fond = '#FFF3E0' WHERE nom_technique = 'DOING';
UPDATE kanbans SET couleur_fond = '#E8F5E9' WHERE nom_technique = 'DONE';

-- ==========================================
-- 3. ENREGISTREMENT DES TRADUCTIONS (Multilangue)
-- ==========================================

-- Traductions pour le Kanban 1 (Nouveau)
INSERT INTO kanban_traductions (kanban_id, langue_id, nom_traduit) VALUES 
(1, 'fr', 'Nouveau'),
(1, 'en', 'New'),
(1, 'mg', 'Vaovao');

-- Traductions pour le Kanban 2 (In progress)
INSERT INTO kanban_traductions (kanban_id, langue_id, nom_traduit) VALUES 
(2, 'fr', 'En cours'),
(2, 'en', 'In progress'),
(2, 'mg', 'Am-panatanterahana');

-- Traductions pour le Kanban 3 (Terminé)
INSERT INTO kanban_traductions (kanban_id, langue_id, nom_traduit) VALUES 
(3, 'fr', 'Terminé'),
(3, 'en', 'Done'),
(3, 'mg', 'Vita');