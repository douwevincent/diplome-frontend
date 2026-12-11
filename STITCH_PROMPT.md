# Stitch Prompt — ENSP Maroua Diploma Platform

Use this prompt in a new Stitch project named **"ENSP Maroua — Gestion et
vérification des diplômes"**. It establishes the complete product, visual
system, screen inventory, realistic content, responsive behavior, and
accessibility requirements.

## Master prompt

```text
Create a cohesive, high-fidelity multi-screen web application for:

ENSP Maroua — Gestion et vérification des diplômes

This is an institutional administration and verification platform for the École Nationale Supérieure Polytechnique de Maroua in Cameroon. It allows authorized staff to create, sign, search, revoke, replace and export diplomas, and allows external users to verify diploma QR codes offline.

Design two clearly related but isolated experiences:
1. A secure administration portal for ADMIN and ISSUER users.
2. A public, standalone offline diploma verifier.

Use French for all UI copy. Produce an operational university/government tool, not a marketing landing page or generic SaaS dashboard.

==================================================
PRODUCT AND AUDIENCE
==================================================

Primary users:
- Administrators who manage accounts, reference data, signing keys and registry exports.
- Issuers who create and sign diplomas.
- Verifiers who import trusted files and verify a QR code offline.

The interface must communicate:
- Institutional authority
- Data integrity
- Security
- Reliability
- Calm, efficient daily use

Avoid:
- Generic purple SaaS styling
- Crypto/blockchain visual language
- Excessive glassmorphism
- Giant marketing headlines
- Excessive pill-shaped controls
- Decorative illustrations that obscure operational workflows
- Charts or product features not described below
- Real personal information, real keys or real secrets

Use clearly fictional sample data where necessary.

==================================================
VISUAL DIRECTION
==================================================

Style:
Modern institutional, editorial, restrained and highly legible. Premium but practical. Strong information hierarchy rather than excessive decoration.

Color palette:
- Deep institutional navy: #0B2E4F
- Active blue: #174A78
- Cameroon-inspired saffron accent: #F2B544
- Trust green / success: #0F766E
- Warning amber: #B7791F
- Destructive red: #B4232D
- Page background: #F3F6F8
- Primary surface: #FFFFFF
- Secondary surface: #EAF0F4
- Border: #D8E1E8
- Primary text: #142433
- Muted text: #66778A

Typography:
- Headlines: Libre Franklin
- Body and controls: Source Sans 3
- Use clear, compact, professional typography. Do not make headings disproportionately large.

Shape and depth:
- 10–12px corner radius for cards and inputs
- Soft borders with subtle shadows
- Strong focus states
- Status represented by text plus icon/shape, never color alone

Brand:
- Simple square monogram containing "ENSP"
- Saffron or white ENSP mark on deep navy
- Optional small line: "République du Cameroun"
- Do not invent an official coat of arms or government seal

Icons:
- Clean line icons, similar to Lucide, embedded as inline SVG
- Decorative icons should not be the only label
- Avoid oversized or colorful icon tiles

Layout:
- Desktop reference size: 1440 × 1024
- Mobile reference size: 390 × 844
- Use generous but efficient spacing
- Use a restrained 12-column grid on desktop
- Do not use stock photos or external image dependencies

==================================================
ADMINISTRATION APPLICATION SHELL
==================================================

Create a consistent desktop application shell for all private admin screens.

Left sidebar:
- Width approximately 260px
- Deep navy background
- ENSP monogram and "Diplômes / Administration"
- Primary navigation:
  - Tableau de bord
  - Diplômes
  - Nouveau diplôme
  - Utilisateurs
  - Référentiels
  - Registre et clés
- Clearly indicate the active page using more than color alone
- At the bottom:
  - Small "Session sécurisée" indicator
  - Current user name and role
  - "Déconnexion" button

Top bar:
- White or very light surface
- Breadcrumb or contextual location
- Compact status indicator: "Registre opérationnel"
- Last synchronization information
- Current user avatar with initials

Main content area:
- Light background
- Max content width around 1280px
- Page title, one-sentence explanation and primary actions aligned consistently
- Primary action visible near the page heading

Responsive behavior:
- Sidebar becomes an accessible slide-over navigation drawer below 900px
- Add a visible menu button in the mobile header
- Keep the page heading and primary action accessible without excessive scrolling
- Tables adapt rather than merely becoming tiny desktop tables

==================================================
SCREEN 1 — ADMIN LOGIN
==================================================

Create a polished, highly trusted administrator sign-in screen.

Layout:
- Desktop split screen
- Left side: deep navy institutional panel with restrained geometric security pattern, ENSP monogram, "République du Cameroun", institution name and a short security statement
- Right side: white sign-in form on a clear surface
- Mobile: collapse to one column and preserve the institutional identity without consuming most of the screen

Content:
- Heading: "Administration des diplômes"
- Supporting text: "Accédez au registre sécurisé de l'ENSP Maroua."
- Visible labels:
  - Nom d'utilisateur
  - Mot de passe
- Auxiliary interaction: "Afficher le mot de passe"
- Primary button: "Se connecter"
- Small note: "L'accès est réservé aux comptes autorisés."

Show loading and error states:
- "Connexion…"
- Inline error alert with icon: "Identifiants incorrects ou compte verrouillé."

Use strong keyboard focus indicators, proper labels and never use placeholder text as the label.

==================================================
SCREEN 2 — DASHBOARD
==================================================

Heading:
"Tableau de bord"

Description:
"Vue synthétique du registre local des diplômes."

Header actions:
- Secondary button: "Actualiser"
- Primary button: "Signer les brouillons"

Status:
- Green inline status: "Registre opérationnel"
- Muted text: "Dernière synchronisation : aujourd'hui à 12:40"

Four principal statistic cards:
1. 1 284 — Diplômes actifs — blue accent
2. 32 — En attente de signature — amber accent
3. 7 — Révoqués — red accent
4. 1 196 — QR générés — green accent

Make these visually informative without adding unsupported graphs. Use large but controlled numerals, short labels and discreet supporting text.

Below the stats, create a two-column dashboard workspace:

Main column:
"Actions fréquentes"
Three useful action cards:
- Créer un diplôme
  "Saisir les données et préparer la signature."
- Gérer les QR codes
  "Rechercher, signer, télécharger ou révoquer."
- Exporter le registre
  "Produire un instantané signé pour les vérificateurs."

"Diplômes récents"
A compact semantic table using fictional data:
Columns: Numéro, Titulaire, Formation, Statut, Signature
Example rows:
- DIP-2026-001284 — Aïssatou Ngo Bakari — Génie informatique — VALIDE — Signé
- DIP-2026-001283 — Samuel Moussa — Génie civil — VALIDE — En attente
- DIP-2026-001282 — Clarisse Mbaïnaou — Électrotechnique — RÉVOQUÉ — Signé

Side column:
"État du registre"
- Version : 2026.12.06
- Dernier export : 06 déc. 2026, 11:15
- Clé active : ENSP-ROOT-2026
- A security note: "Les modificatifs sont journalisés et signés."
- Secondary action: "Voir le registre"

Do not generate meaningless trend charts. Information accuracy is more important.

==================================================
SCREEN 3 — DIPLOMAS LIST
==================================================

Heading:
"Diplômes"

Description:
"Recherche, signature, QR et cycle de vie des diplômes."

Header actions:
- "Nouveau diplôme"
- "Importer CSV"
- "Télécharger les QR"

Filter bar inside a proper search region:
- Search input labeled "Rechercher un diplôme"
  Hint: "Numéro, matricule ou nom"
- Statut select:
  - Tous les statuts
  - Valides
  - Révoqués
  - Remplacés
- Signature select:
  - Signature indifférente
  - Signés
  - Non signés
- Checkbox: "Inclure les supprimés"
- Submit button: "Rechercher"

Table:
Caption: "Liste des diplômes"
Columns:
- Numéro
- Titulaire
- Formation
- Statut
- Signature
- Actions

Rows should include:
- Diploma number as a prominent link
- smaller document identifier below
- Student name and matricule
- Diploma type, session and year
- Status badge
- Signature status and signed date
- "Ouvrir" and contextual destructive action

Use realistic status labels:
- VALIDE
- RÉVOQUÉ
- REMPLACÉ
- EN ATTENTE
- SIGNÉ

Pagination footer:
- "Précédent"
- "Page 1 sur 64"
- "Suivant"
- Show result count

Responsive table:
- Desktop retains a true semantic table
- Narrow container converts rows into labeled stacked records
- Keep each label visible ("Numéro", "Titulaire", etc.)
- Provide horizontal overflow only as a fallback, not as the only mobile solution

==================================================
SCREEN 4 — CREATE DIPLOMA
==================================================

Heading:
"Nouveau diplôme"

Description:
"Créez un brouillon avant signature et génération du QR."

Use a two-column form workspace:
Main column:
- Group 1: "Informations du diplôme"
  - Numéro du diplôme
  - Type de diplôme
  - Parcours
  - Session
  - Mention
  - Année de délivrance

- Group 2: "Titulaire"
  - Matricule
  - Nom complet
  - Date de naissance
  - Lieu de naissance

Side column:
- Sticky "Récapitulatif" panel
- Show how the diploma identity will appear
- Workflow steps:
  1. Brouillon
  2. Signature
  3. QR disponible
- Security note:
  "Le QR code ne sera généré qu'après signature."
- Primary action:
  "Créer le brouillon"
- Secondary action:
  "Annuler"

Show both states:
- Complete and usable
- Inline validation example for missing Type and Parcours:
  "Sélectionnez un type de diplôme et un parcours."

Use clearly visible labels, helper text where useful and 48px minimum control height.

==================================================
SCREEN 5 — DIPLOMA DETAIL
==================================================

Heading:
Student name, for example "Aïssatou Ngo Bakari"
Eyebrow:
"Diplôme DIP-2026-001284"
Status badge:
"VALIDE"

Top action area:
- "Télécharger le QR"
- "Afficher le JWS"
- Overflow menu for "Révoquer" and "Remplacer"

Main two-column layout:

Left, larger column:
Panel "Informations signées"
Display:
- Matricule
- Date et lieu de naissance
- Type
- Département
- Spécialité
- Session
- Mention
- Document ID, using a monospaced treatment
- Révision
- Clé
- Date et heure de signature

Right:
Panel "Contrôle du diplôme"
- A restrained QR preview area
- Signature status
- Trust key identifier
- "Copier le JWS" action
- A short security explanation

Below:
Panel "Historique"
A semantic event table:
- Date
- Transition
- Motif
- Auteur
Example:
06 déc. 2026 11:42 — VALIDE → RÉVOQUÉ — Erreur de saisie — admin.ensp

Also design a draft version of this screen where the main action is:
- "Signer le diplôme"
and a danger action:
- "Supprimer le brouillon"

Do not display a real JWS or real cryptographic material. Use an obviously fake shortened sample or empty-state placeholder.

==================================================
SCREEN 6 — USERS
==================================================

Heading:
"Utilisateurs"

Description:
"Comptes administrateurs, émetteurs et vérificateurs."

Primary action:
"Créer un utilisateur"

Search:
- "Nom d'utilisateur ou email"
- Checkbox: "Inclure les supprimés"
- Button: "Rechercher"

User creation form:
- Nom d'utilisateur
- Email
- Mot de passe initial
- Rôle:
  - Administrateur
  - Émetteur
  - Vérificateur
  - Utilisateur
- Primary button: "Créer"

User table:
Columns:
- Utilisateur
- Rôle
- État
- Suppression
- Actions

Rows:
- username and email
- role select
- ACTIF / VERROUILLÉ
- deletion date when applicable
- contextual actions:
  - Verrouiller / Déverrouiller
  - Réinitialiser
  - Supprimer

Use unmistakable destructive styling and confirmation patterns.

==================================================
SCREEN 7 — REFERENCE DATA AND STUDENTS
==================================================

Heading:
"Référentiels et étudiants"

Description:
"Les suppressions sont logiques et refusées si la ressource est utilisée."

Search region:
- "Matricule ou nom de l'étudiant"
- "Inclure les éléments supprimés"
- "Rechercher"

Four reference panels:
- Départements
- Spécialités
- Types de diplômes
- Parcours

Each panel contains a short list with a contextual delete action. Deleted items use strikethrough plus a visible "Supprimé" label, not opacity alone.

Students panel:
Table columns:
- Matricule
- Nom
- Naissance
- Actions
Use fictional names and locations.

The design should make it clear that deleting a reference is potentially consequential, but should remain compact and usable.

==================================================
SCREEN 8 — REGISTRY AND KEYS
==================================================

Heading:
"Registre et clés"

Description:
"Fichiers signés à distribuer aux postes de vérification."

Two prominent download cards:

1. "Bundle de confiance"
"Contient les clés publiques active, historiques et révoquées."
Button: "Télécharger le bundle"
Metadata:
- Version
- Dernière génération
- Statut de signature

2. "Instantané du registre"
"Produit une nouvelle version signée avec les statuts courants."
Button: "Exporter le registre"
Metadata:
- Version
- Dernière exportation
- Nombre de diplômes inclus

Add a security panel:
"Ne distribuez que des fichiers produits par le registre."
List:
- Clé racine publique uniquement
- Bundle de confiance signé
- Instantané signé
- Aucun secret privé dans cette interface

==================================================
SEPARATE VERIFIER EXPERIENCE
==================================================

Create a public-facing, single-column verifier with a maximum content width around 1120px.

It shares the institutional navy, saffron and typography but has no admin sidebar.

Hero header:
- ENSP monogram
- "École Nationale Supérieure Polytechnique de Maroua"
- Heading: "Vérification d'un diplôme"
- Supporting text:
  "Fonctionne hors ligne après import des fichiers de confiance."
- Visible offline indicator:
  "Mode hors ligne actif"
- Short statement:
  "Aucune donnée n'est envoyée à un serveur."

Use a clear three-step workflow presented as a vertical sequence:

STEP 1 — "Scanner le QR code"
- Explanation:
  "Autorisez la caméra ou collez directement le JWS."
- Primary action: "Ouvrir la caméra"
- Camera preview area with a restrained scanning frame
- Alternative field:
  "Contenu JWS du QR code"
- Show camera permission error state:
  "Caméra indisponible"
- Show a manual input state so desktop users do not need a camera

STEP 2 — "Fichiers de confiance"
Three file-upload areas:
- "Clé publique racine"
  Accepted: .pem, .crt, .cer
- "Bundle de confiance JWS"
  Accepted: .jws, .txt
- "Instantané du registre JWS"
  Accepted: .jws, .txt

Each upload area should show:
- File name when loaded
- "Choisir un fichier"
- "Remplacer"
- Completion indicator with text, not color alone

STEP 3 — "Vérifier le diplôme"
Primary action:
"Vérifier le diplôme"
Loading label:
"Vérification…"

==================================================
VERIFIER RESULT STATES
==================================================

Design clear result cards for these states:

VALID
- Strong green result
- Heading: "Diplôme valide"
- Show claims:
  - Numéro
  - Matricule
  - Nom
  - Type
  - Mention
  - Département
  - Spécialité
  - Version du registre
- Warning:
  "Comparez ces informations avec le document imprimé et vérifiez les dispositifs physiques de sécurité."

REVOKED
- Destructive result
- Heading: "Diplôme révoqué"
- Explain that the document must not be trusted as currently valid.

REPLACED
- Warning result
- Heading: "Diplôme remplacé"
- Explain that another diploma supersedes it.

INVALID SIGNATURE
- Destructive result
- Heading: "Signature invalide"
- State that the JWS may have been modified or corrupted.

UNKNOWN KEY
- Warning result
- Heading: "Clé de signature inconnue"
- Suggest importing an updated trust bundle.

STALE REGISTRY
- Warning result
- Heading: "Registre trop ancien"
- Explain that the registry snapshot must be refreshed.

REGISTRY MISMATCH
- Destructive result
- Heading: "Données du registre incohérentes"
- Explain that the document and registry claims do not match.

Do not rely on color alone. Every result must include a text label, icon and explanatory sentence.

==================================================
DATA AND CONTENT
==================================================

Use consistent fictional sample data:

Institution:
École Nationale Supérieure Polytechnique de Maroua
République du Cameroun

Students:
- Aïssatou Ngo Bakari — MAT-2024007
- Samuel Moussa — MAT-2023114
- Clarisse Mbaïnaou — MAT-2022891

Programs:
- Génie informatique
- Génie civil
- Électrotechnique
- Mathématiques appliquées

Diploma sessions:
- Septembre 2026
- Juillet 2026
- Décembre 2025

Use dates in French format, for example:
06 déc. 2026 à 11:42

Tone of voice:
- Formal
- Direct
- Calm
- Specific
- No promotional superlatives
- No "revolutionary", "next-generation" or blockchain jargon
- Button labels must describe the action exactly

==================================================
RESPONSIVE AND ACCESSIBILITY REQUIREMENTS
==================================================

Apply these requirements to every screen:

- Semantic page structure: header, nav, main, aside, footer where appropriate
- One clear h1 per screen
- Visible form labels; never use placeholders as labels
- Keyboard-visible focus with at least a 3:1 contrast indicator
- Minimum 44–48px target size for primary controls on touch screens
- Search controls grouped in a proper search region
- Tables use captions, column headers and accessible names
- Narrow versions of tables become labeled stacked records
- Status includes text and non-color cues
- Error messages use icon plus text and appear next to the relevant field
- Loading buttons keep their width stable
- Use reduced-motion-friendly transitions
- Do not make navigation depend on hover
- Ensure the mobile navigation does not trap keyboard or screen-reader users
- Maintain useful layouts at 200% browser zoom
- Avoid fixed-height text containers that clip French labels
- Use dynamic viewport units where needed
- Do not hide essential information on mobile; reorganize it

==================================================
OUTPUT EXPECTATION
==================================================

Generate a coherent design system and the screens in this order:

1. Dashboard
2. Diplomas list
3. Create diploma
4. Diploma detail
5. Users
6. Reference data
7. Registry and keys
8. Login
9. Offline verifier
10. Verifier result variants

The final result should feel like one real institutional product, not ten unrelated dashboard templates.

Use inline SVG icons and self-contained visual assets. Do not use external stock photography, external fonts that are not available through the design system, or a generic illustration library.

Make all empty, loading, success, warning and destructive states visually intentional.

Where Stitch generates implementation-oriented output, prefer clean semantic HTML and CSS that can later be converted to Vue 3 components.
```

## Follow-up prompts

If Stitch generates only one screen at a time, keep using the same project and
send these follow-ups as needed.

### Diplomas list

```text
Using the established ENSP Maroua design system, generate the "Diplômes" management screen. Preserve the same admin sidebar, top bar, typography, colors, spacing and status system. Include the search filters, CSV import action, QR archive action, responsive diploma table, pagination and realistic French sample data described in the master brief.
```

### Create diploma

```text
Using the established design system, generate the "Nouveau diplôme" screen as a two-column form with the diploma and student field groups, a sticky recap panel, inline validation, and the signature/QR workflow. Preserve all existing visual tokens.
```

### Diploma detail

```text
Using the established design system, generate the diploma detail screen for Aïssatou Ngo Bakari. Include the signed-information panel, QR and signature control panel, lifecycle actions, and event-history table. Also show the draft-state action treatment for signing or deleting a draft.
```

### Users

```text
Using the established design system, generate the "Utilisateurs" management screen with account search, user creation, role selection, locked/deleted states, and contextual actions for lock, password reset and deletion.
```

### Reference data

```text
Using the established design system, generate the "Référentiels et étudiants" screen with four compact reference-data panels and a searchable student table. Clearly distinguish deleted items with text and strikethrough, not opacity alone.
```

### Registry and keys

```text
Using the established design system, generate the "Registre et clés" screen with trust-bundle and signed-registry download cards, version metadata, signature status, and a concise security guidance panel.
```

### Login

```text
Using the established design system, generate the administrator login screen as a trusted split-screen experience. Use the ENSP institutional identity on the navy side and a clear, accessible form with visible labels, password visibility control, loading state and inline error state.
```

### Offline verifier

```text
Using the established design system, generate the public offline verifier as a separate single-column experience. Include the camera scanner, JWS manual input, three trust-file upload areas, verification action and the VALID result card. Make it clearly usable without a server connection.
```

### Verifier result states

```text
Using the established verifier design, generate the comparison set of result states: valid, revoked, replaced, invalid signature, unknown key, stale registry, and registry mismatch. Each result must include an icon, text heading, explanatory sentence and appropriate severity treatment without relying on color alone.
```
