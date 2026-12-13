# Parti pour l’Action (P.A)

Plateforme web mobile-first du Parti pour l’Action en République démocratique du Congo. Application Next.js conçue pour être déployée sur Vercel et installable comme PWA.

## État du projet

Cette première livraison met en place le socle Next.js, le thème institutionnel et la page publique de présentation. Les espaces membre, direction et administration, l’authentification OTP, la base PostgreSQL, les paiements et la gestion des cartes sont les prochaines phases; aucune donnée réelle ni aucun paiement fictif n’est créé.

## Démarrage local

```bash
npm install
npm run dev
```

## Déploiement

Importer ce dépôt GitHub dans Vercel, sélectionner Next.js et déployer. Les variables et services de production seront configurés lors de l’intégration de la base de données, de l’authentification et des prestataires de paiement.

## Principes de sécurité

- Les rôles et autorisations seront appliqués côté serveur.
- Les membres ne pourront accéder qu’à leurs propres informations.
- La direction n’aura pas accès aux montants et historiques de paiement.
- Les paiements ne seront validés qu’après confirmation fiable du prestataire.
- Aucun numéro de carte bancaire ne sera stocké.
