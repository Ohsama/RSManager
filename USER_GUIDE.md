# Guide d'utilisation - RSManager

Bienvenue dans le guide d'utilisation de **RSManager**, une application web complète de gestion pour votre atelier de réparation de téléphones en Algérie. 

Ce document détaille le fonctionnement de l'application, les flux de travail clés, et en particulier, la logique d'ouverture et de fermeture de la caisse enregistreuse (Register).

---

## Table des Matières
1. [Vue d'ensemble et Démarrage](#1-vue-densemble-et-démarrage)
2. [Authentification et Rôles Utilisateurs](#2-authentification-et-rôles-utilisateurs)
3. [Gestion de la Caisse (Ouverture/Fermeture)](#3-gestion-de-la-caisse-ouverturefermeture)
4. [Gestion des Clients et Réparations](#4-gestion-des-clients-et-réparations)
5. [Impression des Documents (Tickets A5 et Étiquettes)](#5-impression-des-documents-tickets-a5-et-étiquettes)
6. [Gestion des Fournisseurs et Achats](#6-gestion-des-fournisseurs-et-achats)
7. [Point de Vente (POS) et Reprises (Trade-In)](#7-point-de-vente-pos-et-reprises-trade-in)
8. [Tableau de Bord et Rapports Excel](#8-tableau-de-bord-et-rapports-excel)

---

## 1. Vue d'ensemble et Démarrage

RSManager est une application web construite avec **FastAPI** (Backend) et **React/TypeScript/Vite** (Frontend) connectée à une base de données **PostgreSQL**.

### Informations d'accès par défaut :
*   **Identifiants du Propriétaire (Owner) :** 
    *   **Nom d'utilisateur :** `owner`
    *   **Mot de passe :** `admin123`
    *   **Code PIN :** `1234`
*   **Devise par défaut :** DA (Dinar Algérien)

### Lancement en local :
Pour démarrer les serveurs de développement locaux :
Double-cliquez sur le fichier script `run_local.bat` situé à la racine du projet (`c:\Users\KT\Desktop\RSManager\run_local.bat`).
*   Le serveur API FastAPI démarrera sur le port **8000** (`http://127.0.0.1:8000`).
*   Le client Vite démarrera sur le port **5173** (`http://localhost:5173`).

---

## 2. Authentification et Rôles Utilisateurs

RSManager propose deux méthodes de connexion sécurisées via JWT :
1.  **Connexion par mot de passe :** Utilisée pour la connexion initiale de l'appareil ou par les rôles d'administration.
2.  **Connexion par Code PIN (4 chiffres) :** Conçue pour permettre aux techniciens et caissiers de changer de session rapidement sur le point de vente sans saisir un long mot de passe.

### Rôles disponibles et autorisations :
*   **Owner (Propriétaire) / Manager :** Accès total. Peut gérer les utilisateurs, consulter les rapports financiers et exporter les données vers Excel.
*   **Technician (Technicien) :** Accès aux tickets de réparation, au tableau Kanban et à l'allocation des pièces de rechange. Ne peut pas voir les métriques financières globales.
*   **Cashier (Caissier) :** Accès au point de vente (POS) et à la caisse enregistreuse.

---

## 3. Gestion de la Caisse (Ouverture/Fermeture)

La gestion de la caisse (Register) est un élément central de sécurité. Elle empêche les ventes non enregistrées et assure le suivi physique des espèces dans le tiroir-caisse.

```mermaid
graph TD
    A[Début de Shift] --> B[Ouvrir la Caisse]
    B --> C[Saisir le Fond de Caisse - ex: 5000 DA]
    C --> D[Caisse Ouverte - Ventes POS possibles]
    D --> E[Ventes en Espèces - Cumul automatique]
    E --> F[Fin de Shift]
    F --> G[Fermer la Caisse]
    G --> H[Saisir l'Espèce Réelle Constatée]
    H --> I[Calcul Écart: Réel vs Attendu]
    I --> J{Écart > 100 DA ?}
    J -- Oui --> K[Lever le Drapeau de Discrepancy]
    J -- Non --> L[Fermeture Normale]
```

### Logique d'Ouverture :
1.  **Fond de Caisse (Opening Float) :** Lors de l'ouverture de la caisse, le caissier doit saisir le montant en espèces physiquement présent dans le tiroir-caisse (ex. `5000 DA`).
2.  **Contraintes :**
    *   Chaque utilisateur ne peut avoir qu'**une seule session de caisse ouverte à la fois**.
    *   Toutes les opérations POS impliquant un paiement en espèces nécessitent qu'une caisse soit **ouverte** pour le caissier actif. Si aucune session n'est ouverte, l'API renverra un code d'erreur `400 Bad Request` ("No open register session").

### Logique de Suivi des Transactions :
*   Pendant la session, chaque vente payée en **espèces** (`cash` ou la partie espèces d'un paiement mixte) est liée à la session active.
*   Le système maintient un montant **attendu** calculé en temps réel :
    $$\text{Montant attendu} = \text{Fond de Caisse Initial} + \sum \text{Ventes en espèces de la session}$$

### Logique de Fermeture :
1.  **Saisie du montant réel :** À la fin de son service, le caissier compte l'argent physique dans le tiroir et saisit le **Montant de Clôture Réel** (Actual Closing Cash).
2.  **Calcul de l'écart (Discrepancy) :**
    $$\text{Écart} = \text{Montant de Clôture Réel} - \text{Montant Attendu}$$
3.  **Drapeau d'Écart de Caisse (Discrepancy Flag) :**
    *   Si la valeur absolue de l'écart dépasse le seuil défini dans les configurations (`LOW_STOCK_DISCREPANCY_THRESHOLD = 100 DA`), l'application active automatiquement un **drapeau d'anomalie** (`discrepancy_flag = true`) sur cette session de caisse.
    *   Ce drapeau signale immédiatement au propriétaire qu'un audit est requis sur cette session.
4.  **Clôture de session :** Le statut passe à `closed` et l'heure de clôture est enregistrée. Le tiroir est bloqué pour de nouvelles transactions jusqu'au prochain shift.

---

## 4. Gestion des Clients et Réparations

Le cycle de vie d'un téléphone en réparation dans votre atelier suit une machine à états stricte pour éviter toute confusion :

1.  **Received (Reçu) :** Le téléphone est déposé, les symptômes et notes d'état physique sont consignés. Un numéro de ticket unique est généré : `TKT-YYYYMMDD-[5 CARACTÈRES]`.
2.  **Diagnosed (Diagnostiqué) :** Le technicien inspecte l'appareil et met à jour le coût estimé et les notes de diagnostic.
3.  **Awaiting Parts (En attente de pièces) :** Automatiquement déclenché si le technicien tente d'allouer une pièce en rupture de stock, ou sélectionné manuellement.
4.  **In Progress (En cours) :** La réparation physique a commencé.
5.  **Testing (En test) :** La réparation est terminée, l'appareil subit des tests de contrôle qualité.
6.  **Ready (Prêt) :** Le client est notifié que son téléphone est prêt.
7.  **Collected (Récupéré) :** Le client paie les frais au POS et récupère son téléphone.

### Allocation des pièces de rechange (Inventory Allocation) :
*   Lorsqu'un technicien ajoute une pièce de rechange (ex. écran iPhone 13) à un ticket de réparation, la quantité est ajoutée à `allocated_quantity` dans l'inventaire.
*   Le coût de la pièce est instantanément figé au prix d'achat historique de la pièce pour garantir la justesse des calculs de marge bénéficiaire (`cost_price_at_time`).
*   Lors du retrait final (Collected) au POS, le système déduira automatiquement et définitivement les pièces de `stock_quantity` et libérera `allocated_quantity`.

---

## 5. Impression des Documents (Tickets A5 et Étiquettes)

RSManager intègre un service de génération de documents PDF professionnels conçus pour l'activité d'un atelier :

1.  **Reçu de dépôt A5 (Client Deposit Receipt) :**
    *   Généré au format A5 portrait.
    *   Contient les informations de l'atelier, les coordonnées du client, les détails du téléphone (Marque, Modèle, IMEI/Série, type de verrouillage de sécurité), la description de la panne et le coût estimé.
2.  **Étiquette autocollante de réparation (Sticker Label 80×40mm) :**
    *   Format optimisé pour les imprimantes à étiquettes thermiques (80mm de largeur sur 40mm de hauteur).
    *   Contient le numéro de ticket, le nom du client, le modèle de l'appareil, le code de sécurité (PIN/Schéma) et la panne signalée. Se colle directement sur le dos du téléphone pour éviter toute confusion de pièces ou d'appareils.

---

## 6. Gestion des Fournisseurs et Achats

Pour alimenter votre inventaire et maintenir vos stocks de pièces détachées :

1.  **Profils Fournisseurs (Suppliers) :** Gestion de leur nom, personne de contact, numéro de téléphone algérien, adresse et e-mail.
2.  **Bons d'Achat (Purchase Orders) :**
    *   Permet d'enregistrer les factures de pièces reçues des grossistes.
    *   Chaque pièce saisie dans un bon d'achat met automatiquement à jour la quantité en stock (`stock_quantity`).
    *   **Mise à jour automatique du Coût Moyen Pondéré (Weighted Average Cost) :** Si le prix d'achat d'un composant change chez le grossiste, le système recalcule automatiquement le coût unitaire de l'article pour refléter le coût d'achat réel en stock.

---

## 7. Point de Vente (POS) et Reprises (Trade-In)

L'interface POS permet d'encaisser rapidement un panier contenant :
*   Des articles de vente directe (accessoires, téléphones).
*   Des prestations de réparation (encaissement de tickets au statut `Ready`).
*   Des services logiciels (flashage, décodage).

### Reprises (Trade-In) :
*   Vous pouvez intégrer une reprise de téléphone d'occasion directement dans la transaction POS.
*   La valeur estimée de la reprise est déduite du montant total à payer par le client (Discount).
*   **Intégration d'Inventaire Automatique :** Le téléphone repris est automatiquement ajouté dans votre base d'inventaire comme un nouvel article de type `used_phone` avec son IMEI d'origine et son grade esthétique (A, B, C, D), prêt à être revendu.

### Fidélité Client :
*   Chaque achat attribue des points de fidélité au client lié au panier : **1 point par tranche de 100 DA** dépensée.

---

## 8. Tableau de Bord et Rapports Excel

Les propriétaires et gestionnaires disposent d'outils analytiques avancés pour suivre l'activité commerciale en Algérie :

1.  **Métriques du Tableau de bord :**
    *   Chiffre d'affaires brut du jour.
    *   Bénéfice net en temps réel.
    *   Espèces actuelles en caisse.
    *   Alerte visuelle des articles en rupture ou sous le seuil d'alerte.
2.  **Rapports financiers Excel (Générateur openpyxl) :**
    *   Téléchargeable instantanément pour une plage de dates donnée.
    *   **Onglet 1 : Ventes** (Détails des factures, type de transaction, remises de reprise, montants nets et modes de paiement).
    *   **Onglet 2 : Réparations** (Tickets traités, techniciens affectés, coûts de pièces réels, marge nette de service et temps de résolution moyen).
    *   **Onglet 3 : Inventaire** (État actuel des stocks, valeur financière totale immobilisée, avec coloration orange automatique pour les lignes en alerte de stock bas).
