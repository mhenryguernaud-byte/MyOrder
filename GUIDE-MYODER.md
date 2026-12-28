# MyOder — Guide du propriétaire

**MyOder — Your Shopping, Your Way.**
Boutique e-commerce pour le marché américain, exploitée depuis Haïti, avec **paiements 100 % manuels** et **commandes fournisseurs AliExpress 100 % manuelles**.

---

## 1. Ce qui est livré

| Côté client (anglais) | Côté administrateur (français) — `/admin` |
|---|---|
| Accueil : bannière, catégories, promotions, produits populaires, nouveautés, « comment ça marche », avis vérifiés | Tableau de bord : chiffres clés + liste « À faire » |
| Boutique : recherche, catégories, collections, tri | Commandes : filtres (date, client, n° de commande, statut, payée/non payée), export CSV |
| Fiche produit : galerie, prix / prix promo, variantes (couleur, taille…), disponibilité | Fiche commande : client, adresse (boutons « Copier »), produits, quantités, prix, notes internes, historique, e-mails |
| Panier persistant (même après fermeture du navigateur) | **Confirmation manuelle du paiement** (case « j'ai vérifié les fonds » obligatoire) |
| Commande : formulaire complet + récapitulatif avant validation | Bouton **« Ouvrir sur AliExpress »** pour chaque produit + enregistrement de la commande fournisseur payée avec Visa Meru |
| Page de confirmation avec instructions de paiement | Numéro de suivi, statuts, remboursements |
| Suivi de commande (n° + e-mail), déclaration de référence de paiement, avis après livraison | Finances, produits, catégories, moyens de paiement, avis, paramètres, historique des modifications |

### Les 11 statuts
Nouvelle commande · En attente de paiement · Paiement confirmé · Paiement non reçu · Commande fournisseur effectuée · En préparation · Expédiée · En transit · Livrée · Annulée · Remboursée.

### Règles de sécurité appliquées par le code
- Aucune intégration de paiement automatique, aucune API de vérification, aucun webhook.
- Le statut « Paiement confirmé » ne peut être obtenu **que** via le formulaire de confirmation (montant reçu + référence de transaction + case de vérification). La référence déclarée par un client est affichée comme « NON VÉRIFIÉE » et ne change rien.
- Impossible de passer une commande en « Commande fournisseur effectuée », « Expédiée » ou « Livrée » tant que le paiement n'est pas confirmé.
- Aucun champ de carte bancaire sur le site ; rappels de sécurité dans les pages et les e-mails.
- Les liens AliExpress et coûts fournisseurs ne sont jamais envoyés au navigateur des clients.
- Aucune connexion à AliExpress ni à la carte Meru : vous gardez le contrôle total des achats.

---

## 2. Le processus de A à Z

1. Le client commande → statut **En attente de paiement**, n° unique (ex. `MYO-260512-K7Q2M`).
2. Vous recevez l'e-mail « 🛒 Nouvelle commande » avec toutes les informations ; le client reçoit sa confirmation + les instructions de paiement.
3. Carte : collez un lien de paiement de votre prestataire dans la fiche commande → **« Envoyer les instructions de paiement »**. Crypto : l'adresse et le réseau configurés sont déjà communiqués.
4. Vous vérifiez **vous-même** votre compte / portefeuille.
5. Fonds reçus → **« Confirmer le paiement »** → statut **Paiement confirmé** + e-mail au client.
6. Vous ouvrez les produits sur AliExpress, commandez avec l'adresse du client, payez avec votre Visa Meru, puis enregistrez le n° de commande AliExpress et les montants (dépenses comptabilisées automatiquement dans Finances).
7. Vous saisissez le numéro de suivi → statut **Expédiée** + e-mail au client.
8. Livraison → statut **Livrée** + e-mail invitant à laisser un avis (publié seulement après votre validation).

---

## 3. Avant d'accueillir de vrais clients (check-list)

1. **Connexion** : `/admin/login` avec `ADMIN_EMAIL` / `ADMIN_PASSWORD` (fichier `.env`), puis **changez le mot de passe** dans Paramètres.
2. **Paramètres** : vos vraies adresses e-mail (service client + réception des commandes), frais de livraison, délais.
3. **E-mails (SMTP)** : renseignez les variables d'environnement ci-dessous, puis « Envoyer un e-mail de test ». Tant que ce n'est pas fait, les e-mails sont conservés dans « Historique & e-mails » (consultables) mais ne partent pas.
4. **Moyens de paiement** : adresses de portefeuille USDT / BTC / ETH + réseaux exacts ; lien de paiement carte si vous en avez un.
5. **Produits** : les 9 produits fournis sont des exemples — leurs liens AliExpress pointent vers des recherches génériques et les coûts sont estimatifs. Remplacez-les par vos vrais produits (lien exact, prix, images).
6. **Politiques** (livraison, retours 15 jours, confidentialité, CGV) : relisez et adaptez les textes dans `src/lib/policies.ts`.
7. **Nom de domaine** : définissez `APP_URL=https://www.votre-domaine.com` pour les liens des e-mails.

### Variables d'environnement
| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Connexion PostgreSQL |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Compte administrateur créé à la première connexion |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Envoi des e-mails (ex. Brevo : `smtp-relay.brevo.com`, port `587`) |
| `ADMIN_NOTIFICATION_EMAIL`, `SUPPORT_EMAIL` | (Facultatif) valeurs initiales des e-mails |
| `APP_URL` | URL publique utilisée dans les e-mails |

---

## 4. Architecture technique

- **Next.js 16** (App Router, React 19, rendu serveur) — une seule application pour la boutique, l'admin et l'API.
- **PostgreSQL + Drizzle ORM** : 14 tables (produits, catégories, commandes, articles, historique, moyens de paiement, transactions, avis, paramètres, administrateurs, sessions, journal d'audit, journal des e-mails, images).
- **Tailwind CSS 4** + police Plus Jakarta Sans auto-hébergée ; logo SVG MyOder.
- **Nodemailer (SMTP)** : fonctionne avec Brevo, Gmail, Zoho, etc.
- **Sécurité** : mots de passe scrypt, sessions en base (cookie httpOnly, jeton haché), blocage après 5 échecs de connexion, validation serveur (zod), prix toujours recalculés côté serveur, anti-spam (limitation + champ piège), journal de toutes les actions sensibles, en-têtes de sécurité, admin non indexé.
- **Sauvegarde** : export CSV complet des commandes (Paramètres ou Commandes) + sauvegardes automatiques de la base chez l'hébergeur (recommandé : quotidiennes).

---

## 5. Coûts estimés (aucun service payant n'a été intégré)

| Poste | Option recommandée | Coût |
|---|---|---|
| Logiciels (Next.js, PostgreSQL, Drizzle, Nodemailer) | Open source | **0 $** |
| Hébergement de l'application | Railway, Render ou un petit VPS (Hetzner, DigitalOcean) | ~5 à 7 $/mois |
| Base de données | Neon ou Supabase (offre gratuite), ou incluse sur le VPS | 0 à 7 $/mois |
| Nom de domaine `.com` | Namecheap, Cloudflare… | ~10 à 15 $/an |
| E-mails | Brevo (300 e-mails/jour gratuits) ou Gmail + mot de passe d'application | **0 $** |
| Paiements | Manuels : aucun frais d'intégration ; frais éventuels du prestataire de liens de paiement ; frais réseau crypto payés par le client | variable |

**Budget minimum réaliste : ~5 à 15 $/mois + le domaine.** Remarque : l'offre gratuite de Vercel est réservée à un usage non commercial (offre Pro : 20 $/mois).

## 6. Accessibilité depuis Haïti

- Hébergeurs, Neon/Supabase, Brevo, Gmail, registraires de domaines : services en ligne utilisables depuis Haïti ; ils se paient par carte internationale (vérifiez que votre Visa Meru est acceptée par chacun avant de souscrire).
- **Stripe** ne prend pas en charge les entreprises établies en Haïti : ne comptez pas dessus pour les liens de paiement carte.
- **PayPal** est disponible en Haïti, mais les possibilités de *réception* de paiements dépendent du compte : vérifiez avant de l'utiliser. 2Checkout (Verifone) est une autre piste fréquemment proposée pour Haïti, à vérifier également.
- **Crypto** (USDT/BTC/ETH) : utilisable sans restriction particulière avec votre propre portefeuille ; le site affiche simplement l'adresse et le réseau.

---

## 7. Tests réalisés

83 vérifications automatisées de bout en bout ont été exécutées sur le serveur de production (puis les données de test ont été effacées) : pages publiques, calcul serveur des prix, validation du formulaire (e-mail, code ZIP, anti-spam), création de commande, page de confirmation, refus des liens invalides, déclaration de paiement par le client, connexion admin (mauvais mot de passe refusé), toutes les pages admin, interdiction d'expédier avant paiement, confirmation manuelle, commande fournisseur et transactions Visa Meru, suivi, livraison, avis vérifié et modération, finances, export CSV, protections des API, suivi par n° + e-mail, configuration des portefeuilles et des liens de paiement, paramètres de livraison, catégories, dépenses et déconnexion.
