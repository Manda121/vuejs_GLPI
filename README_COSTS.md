# 📝 Gestion des Coûts par Élément (GLPI + SQLite)

Ce document explique le fonctionnement du système de gestion des coûts implémenté dans l'application Vue.js. Ce système combine les coûts natifs de GLPI avec des coûts additionnels stockés localement dans une base SQLite.

## 🚀 1. Le Flux de Saisie (Action Utilisateur)

Lorsqu'un technicien utilise le **Kanban** (`TicketListe.vue`) :
1. Il déplace un ticket vers la colonne **"Terminé"** (Statut 5).
2. Une **Popup** (`AddCostPopup.vue`) s'affiche automatiquement.
3. L'utilisateur saisit un montant qui sera enregistré dans l'API SQLite (`CostSqlite.js`).
    *   *Note : Ce coût n'est pas envoyé à GLPI, il reste dans votre base SQLite locale.*
4. Une fois le coût enregistré, le statut du ticket est mis à jour dans GLPI.

---

## 🏗️ 2. L'Architecture Orientée Objet (Modèles)

La logique métier est centralisée dans les classes du dossier `src/models/` pour garantir la cohérence des calculs :

### A. `Cost.js` (Modèle GLPI)
Gère les coûts natifs de GLPI (`TicketCost`).
*   **Calcul Horaire** : Il utilise la formule `(actiontime / 3600 * cost_time) + cost_fixed + cost_material`.
*   **Normalisation** : Il convertit automatiquement les secondes (`actiontime`) en heures pour le calcul du coût horaire.

### B. `CostSqlite.js` (Modèle SQLite)
Gère les coûts supplémentaires saisis via l'API Spring Boot / SQLite.
*   Il stocke l'ID du ticket GLPI et le montant associé.

### C. `ElementCoutResume.js` (Le Cerveau de l'agrégation)
C'est ici que toute la logique de distribution est centralisée via la méthode `static async getAll()`.
1. Récupère tous les éléments, tous les tickets et tous les coûts.
2. Pour chaque ticket, récupère la liste des équipements liés (`Item_Ticket`).
3. **Règle de Distribution** : 
   *   Si un ticket coûte 100€ et possède 2 ordinateurs liés.
   *   Chaque ordinateur reçoit une part de **100€ / 2 = 50€**.
4. Cumule toutes les parts pour chaque élément unique sur l'ensemble des tickets traités.

---

## 📊 3. L'Affichage des Résultats

La page **"Éléments avec coûts"** (`ListeElementCouts.vue`) affiche le résultat final :

| Colonne | Source | Description |
| :--- | :--- | :--- |
| **Élément** | `Global.js` | Nom et Type de l'actif (Computer, Monitor, etc.) |
| **Coût GLPI** | `Cost.js` | Somme des parts des coûts natifs GLPI. |
| **Coût SQLite** | `CostSqlite.js` | Somme des parts des coûts saisis manuellement. |
| **Total** | *Calculé* | `Coût GLPI + Coût SQLite` |

---

## 🛠️ 4. Comment y accéder ?

1. Assurez-vous que votre API SQLite (Spring Boot) est lancée sur le port configuré dans `apisqlite.js`.
2. Ouvrez le menu **Frontoffice**.
3. Naviguez vers l'URL : `/front/elements-couts`.
4. Pour tester la génération de données : déplacez un ticket vers la colonne "Terminé" dans le Kanban et saisissez un montant.

---

## 💡 Résumé de la Règle Métier
> "Le coût total d'un élément est la somme des coûts de tous les tickets auxquels il est lié. Pour chaque ticket, le coût (GLPI + SQLite) est divisé équitablement entre tous les éléments associés à ce ticket précis."
