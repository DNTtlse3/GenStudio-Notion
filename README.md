# GenStudio-Notion

Ce projet consiste à développer une application Next.js intégrant Notion via le protocole OAuth 2.0, tout en assurant un stockage sécurisé des jetons d'authentification, une gestion fiable des sessions utilisateur et une communication directe avec l'API REST de Notion.

L'application permettra de générer des documents PDF à partir des pages Notion sélectionnées lors de l'intégration. Elle exploitera également les capacités de l'intelligence artificielle afin d'améliorer la qualité rédactionnelle, la structure et la présentation des documents produits.


## Technologies utilisées

- **Frontend** : Next.js, React, TypeScript
- **Backend** : Next.js(API Routes), TypeScript
- **Base de données** : SQLite(better-sqlite3)
- **Génération de PDF** : Puppeteer
- **Authentification** : Notion OAuth
- **Intelligence artificielle** : Ollama(modèles LLM locale)

## Prérequis

- **Node.js 18** ou version ultérieure
- **pnpm**
- Une **intégration Notion** configurée avec des identifiants OAuth 2.0 valides
- **Ollama** installé localement
- Le modèle **qwen2.5:3b** téléchargé et disponible dans Ollama

## Structure du Projet
```text
GenStudio-Notion
|--- app/          Page,Layout et routes API Next.Js             
|--- lib/          Services
|--- tests/        Tests Vitest
|--- public/	   Ressources
|--- package.json  Scprits du workspace
|--- README.md             
```
## Pour commencer

### 1. Cloner le répertoire
```bash
git clone <repo-url>
cd GenStudio-Notion
```
### 2. Installations des dépendances
```bash
pnpm install
```

### 3. Configuration des variables d'environment

Créer un fichier de variables d'environement dans `GenStudio-Notion/.env.local`

```env

APP_URL=http://localhost:3000

NOTION_CLIENT_ID=remplacer_par_le_client_id
NOTION_CLIENT_SECRET=remplacer_par_le_client_secret
NOTION_REDIRECT_URI=http://localhost:3000/api/auth/notion/callback
NOTION_AUTH_URL=https://api.notion.com/v1/oauth/authorize
NOTION_API_VERSION=2026-03-11

ENCRYPTION_KEY=remplacer_par_une_cle_base64_de_32_octets


DATABASE_PATH=./.data/app-data.sqlite

NODE_ENV=development
```

Généner une clé de chiffrement de jeton à l'aide de :
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Assurez-vous que l'URI de redirection de votre intégration Notion corresponde exactement à:

```text
http://localhost:3000/api/auth/notion/callback
```


### 4. Lancer l'application

Pour exécuter l'application en mode développement, utilisez la commande suivante :

```bash
pnpm dev
```

Pour exécuter l'application en mode production, ajoutez d'abord la variable suivante dans votre fichier `.env.local` :

```env
NODE_ENV=production
```

Si vous avez apporté des modifications au code, vérifiez que le projet ne contient aucune erreur de typage :

```bash
pnpm typecheck
```

Ensuite, générez la version de production :

```bash
pnpm build
```

Enfin, démarrez l'application :

```bash
pnpm start
```

Une fois lancée, l'application est accessible à l'adresse suivante :

<http://localhost:3000>


## Scripts disponibles
|Script|Description|
|---------|---------|
|`pnpm dev`|Développer l'application Next.Js|
|`pnpm build`|Construire la version production|
|`pnpm start`|Lancer la version production|
|`pnpm test`|Exécuter les test en mode surveillance|
|`pnpm test:run`|Exécuter les tests une seule fois|
|`pnpm typecheck`|Vérifier les types TypeScript|


## Présentation de l'application Next.JS

Voici les Frontend requests

|Endpoint|Méthode|Description
|---------|---------|---------|
|`/api/auth/notion/connect`|`GET`|Créer une URL d'authorisation OAuth.|
|`/api/auth/notion/callback`|`GET`|Échanger un code OAuth contre des jetons.|
|`/api/notion/status`|`GET`|Vérifier l'état de la connexion de l'utilisateur actuel.|
|`/api/auth/notion/disconnect`|`POST`|Supprimer la connexion Notion enregistrée.|
|`/api/notion/page`|`GET`|Récupérer la liste des pages Notion auxquelles l'utilisateur a accordé l'accés lors de l'autorisation OAuth.|
|`/editor/[id]/generate`|`POST`|Permet de s'assurer que la demande de génération du PDF est bien une session provenant de l'application|
 


# Pipeline de génération PDF

Pour générer un document PDF à partir d'une page Notion, l'application s'appuie sur l'API Notion afin de récupérer l'ensemble du contenu de la page. Dans Notion, le contenu est représenté sous la forme d'un arbre de blocs (*blocks*). Chaque bloc possède un type précis (paragraphe, titre, liste, image, tableau, citation, etc.) ainsi que des propriétés spécifiques.

```text
Note :
	Le pipeline est développé en JavaScript afin de favoriser un développement rapide. Ce choix a été effectué
	dans le but d'obtenir une solution fonctionnelle dans les meilleurs délais avant d'envisager d'éventuelles
	optimisations ou une migration vers TypeScript.
```

L'objectif du pipeline est de :

1. Récupérer l'ensemble des données depuis Notion.
4. Générer un document HTML structuré.
5. Générer une feuille de style CSS.
6. Convertir le document HTML PDF via Puppeteer.


## 1. Récupération des données Notion

### Récupération des enfants d'un bloc

Pour obtenir les enfants d'un bloc, on utilise l'endpoint suivant :

```bash
https://api.notion.com/v1/blocks/${blockID}/children
```

Dans la réponse d'un bloc, la propriété `has_children` indique si ce bloc possède des enfants.

Exemple :

```json
{
  "id": "block-id",
  "type": "bulleted_list_item",
  "has_children": true
}
```

Lorsque cette propriété vaut `true`, le pipeline effectue une nouvelle requête sur l'endpoint `/children` afin de récupérer récursivement tous les blocs descendants.

### Récupération d'une page

```bash
https://api.notion.com/v1/pages/${pageID}
```

Cet endpoint permet d'obtenir les métadonnées de la page.

### Récupération d'un bloc

```bash
https://api.notion.com/v1/blocks/${blockID}
```

Permet de récupérer les informations détaillées d'un bloc spécifique.

### Récupération d'une base de données

```bash
https://api.notion.com/v1/databases/${databaseID}
```

Permet d'obtenir le schéma complet d'une base de données.

### Récupération d'une Data Source

```bash
https://api.notion.com/v1/data_sources/${dataSourceID}/query
```

Permet de récupérer les pages contenues dans une source de données ainsi que leurs propriétés.


## 2. Génération du document HTML

Après récupération des données via les endpoints, l'application construit une structure arborescente représentant fidèlement la hiérarchie présente dans Notion
en utilisant des balises balises `HTML` sur lesqeulles on définit des class pour le styles CSS.

Exemple :

```html
<div class="block_P">
    <div class="parent_P">
        <h1>Recherche</h1>


    </div>
    <div class="Children_P">
        <div class="block_P">
            <div class="content_P">
                <div class="block_P">
                    <div class="parent_P">
                        <h2>Objectif</h2>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <p>Définissez clairement l’objectif principal et la signification du projet.</p>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <p></p>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <h2>Portée</h2>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <p>Décrivez les limites et les livrables du projet.</p>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <p></p>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <h2>Chronologie</h2>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <p>Fournissez un calendrier global avec des étapes clés.</p>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <p></p>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <h2>Ressources</h2>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <p>Énumérez les ressources et les outils requis pour le projet.</p>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <p></p>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <h2>Évaluation des risques</h2>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <p>Identifiez les risques et les stratégies d’atténuation.</p>


                    </div>
                </div>

                <div class="block_P">
                    <div class="parent_P">
                        <p></p>


                    </div>
                </div>

            </div>
        </div>
    </div>
</div>
```

La récupération d'une page est réalisé récursivement.

```js
export async function MakeTemplate(blockID, signal) {

	const htmlTemplate = await getNotionBlockToHtml(blockID, processBlockNotion, signal);

	return htmlTemplate;
}

```

Pour cela la fonction `MakeTemplate` va appeler la fonction récursive `getNotionBlockToHtml`.


```js
async function getNotionBlockToHtml(blockID, handler, signal){

	const askBlock = await RetrieveBlock(blockID, signal);

	const typeCurrentBlock = askBlock.type;

	let htmlTemplate ="<div class=\"block_P\">\n";


	const template = await handler(typeCurrentBlock, askBlock, signal);

	htmlTemplate +="	<div class=\"parent_P\">\n";
	htmlTemplate +=`		${template}\n`;
	htmlTemplate +="	</div>\n";


	const spaceIdent1 = (askBlock.has_children) ? "				" : "" ;
	const spaceIdent2 = (askBlock.has_children) ? "					" : "" ;

	if(askBlock.has_children){
		htmlTemplate +="	<div class=\"Children_P\">\n";
		htmlTemplate +="		<div class=\"block_P\">\n"
		htmlTemplate +="			<div class=\"content_P\">\n"
	}

	htmlTemplate += spaceIdent1 + getProcessOCTag("open", typeCurrentBlock);

	if(askBlock.has_children){

		/*On récupére tous les enfants(block) du block*/
		const askBlockChildren = await RetrieveAllBlockChildren(blockID, signal);

		for(const block of askBlockChildren){

			const cTemplate = await getNotionBlockToHtml(block.id, handler, signal);

			htmlTemplate +=  spaceIdent2 + cTemplate + "\n";
		}
	}

	htmlTemplate += spaceIdent1 + getProcessOCTag("close", typeCurrentBlock);

	if(askBlock.has_children){
		htmlTemplate +="			</div>\n"
		htmlTemplate +="		</div>\n"
		htmlTemplate +="	</div>\n";
	}
	htmlTemplate +="</div>\n";

	return htmlTemplate;
}
```

Cette étape permet d'obtenir une représentation complète de la page en document HTML indépendamment de l'API Notion.

Chaque type de bloc Notion est d'abord converti vers une balise HTML équivalente. Néanmoins, certains blocs ne disposent pas d'une correspondance directe avec une seule balise HTML. Pour résoudre cette problématique, un modèle de données intermédiaire a été mis en place afin d'encapsuler les informations des blocs Notion et de faciliter leur transformation vers le rendu HTML final.

Exemple sans correspondance avec un balise `HTML`. Il s'agit ici du block de type `table`.

```js
function getTableRowNotionToHtml_F1(block){

	let template = `		<div class="infoTable">\n`;

	for(const cell of block.table_row.cells){

		let buffer = "";

		for(const v of cell){

			buffer += getProcessNotionAnnotations(v.annotations, v.plain_text);
		}

		template += `			<div class="rowTable"><span>${buffer}</span class="labelTable"></div>\n`;
	}

	template += `		</div>\n`;

	return template;
}
```

Le résultat qui sera obtenue de `getTableRowNotionToHtml_F1` sera par la suite encapsulé entre `<div class="gridTable>` et `</div>`
grâce à la fonction `getProcessOCTag` capable de générer des balises ouvrante et fermante personalisé comme `<div class="gridTable>` et `</div>`.



Exemple de correspondance avec balise `HTML`:

| Bloc Notion | HTML généré |
|-------------|------------|
| heading_1 | `<h1>` |
| heading_2 | `<h2>` |
| paragraph | `<p>` |
| bulleted_list_item | `<li>` |
| numbered_list_item | `<li>` |
| quote | `<blockquote>` |
| code | `<pre><code>` |
| image | `<img>` |


## 5. Génération de la feuille du styles CSS

Le style CSS généré est entièrement conçu à la main à partir de diverses sources de référence, présentées dans la section « Références », afin de garantir un contrôle précis du rendu des documents. 

Le style peut être facilement modifié ou étendu pour répondre à des besoins spécifiques, personnaliser l'apparence des documents ou ajouter de nouvelles fonctionnalités de mise en forme.

L'ensemble des styles est défini dans le fichier `GenStudio-Notion/lib/pipeline/pipelineUtils.ts`.

Le CSS permet notamment de définir :

- La typographie
- Les marges
- Les espacements
- Les couleurs
- Les sauts de page
- Le comportement des tableaux
- Le rendu des images

Exemple :

```css
body {
    font-family: Inter, sans-serif;
    margin: 40px;
}

h1 {
    page-break-after: avoid;
}

img {
    max-width: 100%;
}
```

## 6. Prévisualisation


## 7. Conversion HTML vers PDF

Une fois le HTML généré, l'application utilise Puppeteer pour convertir le document en PDF.

Pipeline :

```text
Page Notion => API Notion => HTML / CSS => Puppeteer => PDF
```

Exemple :

```typescript
const browser = await puppeteer.launch();

const page = await browser.newPage();

await page.setContent(html, {
    waitUntil: "domcontentloaded"
});

await page.pdf({
    format: "A4",
    printBackground: true
});

await browser.close();
```

Puppeteer utilise Chromium afin de générer un PDF.


## Architecture globale
```mermaid
flowchart TD
    B1[Authentification OAuth]
    B2[Obtention de l'Access Token]
    B3[Appels à l'API REST Notion]
    B4[Récupération des pages accessibles]
    B5[Extraction récursive des blocs]
    B6[Transformation des blocs en document HTML]
    B7[Application des styles CSS]
    B8[Génération du document avec Puppeteer]
    B9[PDF]

    B1 --> B2
    B2 --> B3
    B3 --> B4
    B4 --> B5
    B5 --> B6
    B6 --> B7
    B7 --> B8
    B8 --> B9
```
Cette architecture présente l'avantage d'être indépendante de Notion pour les étapes de rendu. Une fois les données transformées dans le modèle interne, il devient possible de générer non seulement des PDF, mais également du HTML, du Markdown ou d'autres formats de sortie.

# Installation et utilisation d'Ollama

## 1. Installation d'Ollama

Pour commencer, il faut d'abord installer Ollama. Voici les commandes à exécuter selon votre système d'exploitation : Windows, Linux ou macOS.

### 1.1 Installation sur macOS

```bash
curl -fsSL https://ollama.com/install.sh | sh
```

### 1.2 Installation sur Linux

```bash
curl -fsSL https://ollama.com/install.sh | sh
```

### 1.3 Installation sur Windows

```bash
winget install -e --id Ollama.Ollama
```

Si vous rencontrez un problème lors de l'installation, consultez la documentation officielle :

https://ollama.com/download


## 2. Installation d'un modèle

Pour installer un modèle, utilisez la commande suivante :

```bash
ollama pull qwen2.5:3b
```

Le modèle qui est précisé au dessus et le modèle qui est utilisé dans l'application.

## 3. Lancement d'un modèle

Pour lancer le modèle, utilisez la commande suivante :

```bash
ollama run qwen2.5:3b
```

Cette commande permet d'interagir directement avec le modèle depuis le terminal.


## 4. Lancement du serveur Ollama

Dans le cadre de ce projet, il est nécessaire de démarrer le serveur Ollama avant de lancer l'application.

Utilisez la commande suivante :

```bash
ollama serve
```

Une fois le serveur démarré, l'application pourra communiquer avec Ollama.

# Création d'une connexion OAuth Notion

Avant de pouvoir utiliser l'application, il est nécessaire de créer une connexion OAuth 2.0 dans Notion afin d'obtenir les identifiants permettant l'authentification des utilisateurs.

## 1. Créer un compte Notion

Si vous ne disposez pas encore d'un compte Notion :

1. Rendez-vous sur https://www.notion.so/.
2. Créez un compte ou connectez-vous à un compte existant.
3. Créez ou rejoignez un espace de travail (Workspace).

### 2. Accéder au portail développeur

1. Rendez-vous sur :

```text
https://www.notion.so/developers
```

2. Cliquez sur **Developer Portal**.

### 3. Créer une nouvelle connexion

1. Dans le portail développeur, cliquez sur **New Connection**.
2. Saisissez un nom pour votre connexion.
3. Sélectionnez le type **OAuth**.
4. Choisissez le Workspace associé à votre intégration.
5. Créez la connexion.

### 4. Configurer l'URL de redirection

Dans les paramètres de la connexion, ajoutez l'URL de redirection autorisée.

```text
http://localhost:3000/api/auth/notion/callback
```

### 5. Récupérer les identifiants OAuth

Une fois la connexion créée, Notion fournit les informations suivantes :

- Client ID
- Client Secret

Note : Le Client Secret n'est visible qu'une seule fois lors de la création ou de la réinitialisation du Client Secret de la connexion OAuth. Pensez à le sauvegarder immédiatement dans le `.env.local` ou un dans environ.

Ces identifiants seront nécessaires pour configurer l'application.

### 6. Configurer les variables d'environnement

Ajoutez les variables suivantes dans le fichier `.env.local` :

```env
NOTION_CLIENT_ID=votre_client_id
NOTION_CLIENT_SECRET=votre_client_secret
NOTION_REDIRECT_URI=http://localhost:3000/api/auth/notion/callback
```

### 7. Vérifier la configuration

Lancez ensuite l'application :

```bash
pnpm dev
```

Depuis la page de connexion, cliquez sur **Se connecter avec Notion**.

Si la configuration est correcte :

1. L'utilisateur est redirigé vers Notion.
2. Il s'authentifie avec son compte.
3. Il autorise l'application à accéder aux ressources sélectionnées.
4. Notion redirige l'utilisateur vers l'application avec un code d'autorisation.
5. L'application échange ce code contre un jeton d'accès OAuth 2.0.

## Limites du projet

### Limite de l'API Notion

L'API Notion ne propose pas de fonctionnalité native permettant d'exporter directement une page complète au format HTML. L'application doit donc reconstruire un document HTML à partir des données fournies par les différents endpoints de l'API, ce qui complexifie le traitement et augmente le risque d'erreurs de conversion.

En effet, certains blocs Notion ne possèdent pas d'équivalent direct en HTML. Leur restitution nécessite alors la mise en place d'une implémentation personnalisée afin de reproduire au mieux leur structure et leur comportement à l'aide de balises HTML et de règles de style adaptées.

### Dépendance à la qualité du prompt

La structure finale du document peut fortement dépendre du prompt envoyé au modèle Ollama, si jamais on demande à l'IA d'améliorer. Un prompt mal conçu peut provoquer la génération d'une solution qui ne satisfait pas le résultat attendu. 

### Variabilité des modèles d'intelligence artificielle

Le rendu produit par Ollama peut varier selon le modèle utilisé, la quantité de contexte disponible et les ressources matérielles du système. Un même document peut donc générer des résultats légèrement différents.

### Temps de génération

Le pipeline de génération comprend plusieurs étapes successives :

1. Récupération des données Notion via les endpoints.
2. Génération du document HTML à partir des données lues par les endpoints.
3. Génération du PDF avec Puppeteer.

Cette chaîne de traitement augmente le temps total nécessaire à la production du document. Puisque l'étapes 1 peut
prendre beaucoups de temps. L'étape 1 dépend complétement du réseaux. Donc il réseaux très aura un impact assez siginifictif en terme de performance.
De plus si on décide de faire à l'IA pour apporter des améliorations sur le PDF qu'on souhaite générer alors là encore l'IA peut prendre du temps, puisque
l'amélioration que l'IA va apporter va fortement dépendre du prompt. D`où un prompt assez complexe aura tendance à nécessiter plus lorsque l'IA va faire la demande qu'on lui demande.

### Consommation des ressources matérielles

L'exécution locale d'Ollama ainsi que le lancement d'une instance Chromium via Puppeteer nécessitent une quantité importante de mémoire et de puissance de calcul. Les performances peuvent être limitées sur des machines dont la configuration est assez minimiliste.

### Fidélité visuelle

L'objectif du projet est de produire un document professionnel plutôt qu'une copie exacte de la page Notion lue. Certaines différences de mise en page, d'espacement ou de styles peuvent exister entre la page originale et le PDF généré.

### Dépendance

Le fonctionnement de la solution dépend :

- de la disponibilité de l'API Notion ;
- de la validité des jetons OAuth;
- du moteur Chromium utilisé par Puppeteer.

Une défaillance de l'un de ces composants peut empêcher la génération correcte du document. Quant au modèle Ollama s'il n'est pas disponible, la génération du PDF reste toujours possible à condition tous dépendances soit satisfaite.  

### Sécurité des données

L'application ne stocke pas les contenus récupérés depuis Notion. Les données sont uniquement utilisées durant la génération du document puis sont éliminées du processus de traitement.

Seule la session utilisateur est conservée, accompagnée d'un jeton d'accès chiffré permettant de communiquer avec l'API Notion.


# Références

## 1. Références CSS et UI

### Documentation CSS

- CSS Modules
  - https://github.com/css-modules/css-modules
- Guide CSS Google Workspace
  - https://developers.google.com/workspace/add-ons/guides/css?hl=fr
- Couleurs HTML
  - https://htmlcolorcodes.com/fr/

### Exemples et modèles d'interface

- Modèle de page inspiré de Google Chrome
  - https://www.geeksforgeeks.org/web-templates/design-a-google-chrome-page-template-using-html-and-css/


## 2. Références Next.js et React

### Next.js

- Site officiel
  - https://nextjs.org/
- Layouts et Pages
  - https://nextjs.org/docs/app/getting-started/layouts-and-pages
- Cookies
  - https://nextjs.org/docs/app/api-reference/functions/cookies
- allowedDevOrigins
  - https://nextjs.org/docs/app/api-reference/config/next-config-js/allowedDevOrigins
- Templates Vercel
  - https://vercel.com/templates/next.js

### React

- React Hooks
  - https://react.dev/reference/react/hooks

### API Web

- Fetch API
  - https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch

### Icônes

- React Icons
  - https://react-icons.github.io/react-icons/icons/bs/


## 3. Références Notion API

### Documentation officielle

- Introduction
  - https://developers.notion.com/reference/intro
- Recherche
  - https://developers.notion.com/reference/post-search
- Blocs
  - https://developers.notion.com/reference/block
- Rafraîchissement des tokens OAuth
  - https://developers.notion.com/reference/refresh-a-token
- Codes d'erreur
  - https://developers.notion.com/reference/status-codes

### Intégration du projet

- Types Notion
  - https://github.com/DNTtlse3/Notion-connector/blob/main/apps/web/types/notion.ts
- Client API
  - https://github.com/DNTtlse3/Notion-connector/blob/main/apps/web/lib/api-client.ts


## 4. Références Backend et Base de données

### SQLite

- Better SQLite3
  - https://github.com/WiseLibs/better-sqlite3/blob/HEAD/docs/api.md

### Chiffrement

- AES
  - https://fr.wikipedia.org/wiki/Advanced_Encryption_Standard
- Exemple AES-GCM
  - https://gist.github.com/lauslim12/4ec0552c8e3bbb690f4e527ccf49ab72
- Implémentation du projet
  - https://github.com/DNTtlse3/Notion-connector/blob/main/apps/server/src/utils/crypto.ts

### Node.js

- Buffer API
  - https://nodejs.org/api/buffer.html


## 5. Références Génération PDF et IA

### Ollama

- API Generate
  - https://docs.ollama.com/api/generate

### Puppeteer

- Documentation officielle
  - https://pptr.dev/category/introduction
  
### Quill React

- Documentation officielle
 - https://quilljs.com/docs/quickstart
