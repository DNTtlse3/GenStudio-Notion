/*
	Note : 
		Finir d'implémenter tous les types de block de Notion avec leur traitement correspondant.
		Même chose pour les propriétés d'un child_database.

		Penser à comment afficher les child_database avec plus de 4 colonnes.

		Fait une fonction avec les styles pré-remplies.

	Note : Le code css pour les column_list et column est à définir
*/


import { 
	RetrieveDatabase,  
	QueryAllDataSourceRows,
	RetrieveAllBlockChildren,
	RetrievePage,
	RetrieveBlock
} from "./pipelineEndpoints.js";


/*************************************************************************
 * 
 * Référence :
 * 	- https://developers.notion.com/reference/intro
 * 	- https://developers.notion.com/reference/block
 *  - https://developers.notion.com/reference/intro => section Endpoints
 * 
 *
 *************************************************************************/


/*===================================================================================*/


function getProcessNotionAnnotations(annotations, plain_text){

	let template = plain_text;

	if(annotations.code){

		template = `<code>${template}</code>`;
	}

	if(annotations.bold){

		template = `<strong>${template}</strong>`;
	}

	if(annotations.italic){

		template = `<em>${template}</em>`;
	}

	if(annotations.strikethrough){

		template = `<s>${template}</s>`;
	}

	if(annotations.underline){

		template = `<u>${template}</u>`;
	}

	if(annotations.color !== "default"){

		template = `<span style="color:${annotations.color}">${template}</span>`;
	}

	return template;
}


/*===================================================================================*/

/*
	Cette fonction permet d'avoir des balises ouvrante et fermante. Dans Notion
	certains block n'ont pas données qui peuvent être traités. Par contre souvent
	ces blocks on des blocks enfants, ou encapsule. C'est le cas de table, bulleted_list_item,
	etc...
*/
function getProcessOCTag(typeTag, typeBlock){

	let template = "";

	if(typeTag === "open"){

		template += "<";

	}else if(typeTag === "close" && typeBlock === "divider"){

		return "";

	}else if(typeTag === "close" && typeBlock === "toggle"){

		/*
			Sur getToggleNotionToHtml pour l'autre traitment.
		*/
		return "</details>\n\n";

	}else if(typeTag === "close"){

		template += "</";

	}
	else{

		return "";
	}

	function tag(type){ 

		switch(type){

			case "bulleted_list_item":

				return "ul";

			case "numbered_list_item":

				return "ol";

			case "column_list":

				return `div ${typeTag === "open" ? "class=\"columns\"" : ""}`;

			case "column":

				return `div ${typeTag === "open" ? "class=\"column\"" : ""}`;

			case "divider":

				return "hr/";

			case "table":

				/*return `table ${typeTag == "open" ? "border=\"1\"" : ""}`;*/

				return `div ${typeTag === "open" ? "class=\"gridTable\"" : ""}`;

			case "table_of_contents":

				return `nav ${typeTag === "open" ? "class=\"navigation\"" : ""}`;

			default:

				return "";
		};
	};

	/*
		Condition pour les blocks qui ne sont pas référencer dans
		le switch de la fonction tag.
	*/

	const res = tag(typeBlock);

	if(res.length !== 0){


		/*
			Cette fonction permet de faire un enchaînnement de balises. Très utile
			pour éviter de complexifier la fonction getNotionBlockToHtml. Ici il
			s'agit du cas où on a un block table avec des enfants table_of_row. 

			Exemple:

					</section>
				</div>
		*/
		const remainTag = (typeBlock, typeTag) => {

			if(typeBlock === "table"){

				return (typeTag === "open") ? '	<section class="cardTable">\n' : '	</section>\n';

			}else{
				
				return "";
			}

		};

		
		const tagClose = (typeTag === "close") ? remainTag(typeBlock, typeTag) : "";

		const tagOpen  = (typeTag === "open" ) ? remainTag(typeBlock, typeTag) : "";

		return tagClose + template + `${res}>\n${tagOpen}`;

	}else{

		return "";
	}

}



/*===================================================================================*/

/*Note : Réfléchir à l'indentation lorsque has_children est true*/

async function getNotionBlockToHtml(blockID, handler, signal){

	/*On demande à l'API Notion de nous donner le block qui a pour ID blockID*/
	const askBlock = await RetrieveBlock(blockID, signal);

	/*On traite en premier le block parent*/
	const typeCurrentBlock = askBlock.type;

	//console.log(typeCurrentBlock);


	/*Variable dans laquelle on va stocker les Blocks Notion convertit en HTML*/
	let htmlTemplate ="<div class=\"block_P\">\n";

	/*
		On applique le traitement approprié selon le type du block.
		Dans ce cas ici on l'applique en premier au block parent.
	*/
	const template = await handler(typeCurrentBlock, askBlock, signal);

	htmlTemplate +="	<div class=\"parent_P\">\n";
	htmlTemplate +=`		${template}\n`;
	htmlTemplate +="	</div>\n";

	/*
		On vérifie si notre block parent à bien des enfants


		Note : Lorsque un block à des enfants, vérifier si ça nécessite des balies ouvrante
		et fermante. Exemple bulleted_list_item renvoie des <li>text</li>, alors
		que il faut <ul><li>text</li>...</ul>.
	*/

	/*
		Comment certains block ne continnent pas de data, mais ont des enfants
		alors on applique les balises html nécessaires pour le traitement selon
		ce qu'il représente.
	*/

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

/*===================================================================================*/


function getParagraphNotionToHtml(block){

	let template = "<p>";

	for(const data of block.paragraph.rich_text){

		template += getProcessNotionAnnotations(data.annotations, data.plain_text);
	}

	template += "</p>\n\n";

	return template;
}


/*===================================================================================*/


function getHeading1NotionToHtml(block){

	let template = "<h1>";

	for(const data of block.heading_1.rich_text){

		template += getProcessNotionAnnotations(data.annotations, data.plain_text);
	}

	template += "</h1>\n\n";

	return template;
}

/*===================================================================================*/


function getHeading2NotionToHtml(block){

	let template = "<h2>";

	for(const data of block.heading_2.rich_text){

		template += getProcessNotionAnnotations(data.annotations, data.plain_text);
	}

	template += "</h2>\n\n";

	return template;
}

/*===================================================================================*/


function getHeading3NotionToHtml(block){

	let template = "<h3>";

	for(const data of block.heading_3.rich_text){

		template += getProcessNotionAnnotations(data.annotations, data.plain_text);
	}

	template += "</h3>\n\n";

	return template;
}

/*===================================================================================*/


function getHeading4NotionToHtml(block){

	let template = "<h4>";

	for(const data of block.heading_4.rich_text){

		template += getProcessNotionAnnotations(data.annotations, data.plain_text);
	}

	template += "</h4>\n\n";

	return template;
}


/*===================================================================================*/

function getTableRowNotionToHtml(block){

	let template = `	<tr>\n`;

	for(const cell of block.table_row.cells){

		let buffer = "";

		for(const v of cell){

			buffer += getProcessNotionAnnotations(v.annotations, v.plain_text);
		}

		template += `		<td>${buffer}</td>\n`;
	}

	template += `	</tr>\n`;

	return template;
}

/*===================================================================================*/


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
/*===================================================================================*/


export function getImageNotionToHtml(block){

	let template = "";

	if(block.image.type === "file"){

		template += `<img width="700" height="" src="${block.image.file.url}"/>\n\n`;

	}else{

		template += `<img width="700" height="" src="${block.image.external.url}"/>\n\n`;
	}

	return template;
}


/*===================================================================================*/


async function getChildPageNotionToHtml(block, signal){

	let template = "";

	const page_title = block.child_page.title;

	/*
		On fait appel ici RetrievePage pour obtenir des informations
		supplémentaires sur le block. Puisque RetrieveBlock et RetrievePage
		ne donne pas exactement le même résultat.
	*/
	const askPage = await RetrievePage(block.id, signal);

	if(askPage.cover){

		if(askPage.cover.type === "file"){

			template += `<img width="700" height="" src="${askPage.cover.file.url}"/>\n`;

		}else{

			template += `<img width="700" height="" src="${askPage.cover.external.url}"/>\n`;
		}
	}

	template += `<h1>${page_title}</h1>\n\n`;

	return template;

}

/*===================================================================================*/

/*
	Fonction pour traiter les propriété dans une database
*/
function processDatabasePropertyType(type, value){

	switch(type){

		case "title":

			let title = "";

			for(const rich_text of (value[type] ?? [])){

				title += getProcessNotionAnnotations(rich_text?.annotations ?? {}, rich_text?.plain_text ?? "");
			}

			return title;

		case "select":

			if((value[type]?.color ?? "default") !== "default"){

				return `<p style="color:${value[type].color}" >${value[type].name ?? ""}</p>`;

			}else{

				return value[type]?.name ?? "";
			}

		case "multi_select":

			let buffer = "";

			for(const n of (value[type] ?? [])){

				if((value[type].color ?? "default") !== "default"){

					buffer += `<p style="color:${value[type].color}">${n?.name ?? ""}</p>` + ", ";

				}else{

					buffer += (n?.name ?? "") + ", ";
				}
			}

			buffer = buffer.replace(/, $/, "");

			return buffer;

		case "date":

			return value[type]?.start ?? "";

		case "status":

			return value[type]?.name ?? "";

		case "people":

			return value[type]?.name ?? "";

		case "checkbox":

			if(value[type]?.checkbox === true){

				return "<input type=\"checkbox\" id=\"scales\" name=\"scales\" checked />";

			}else if(value[type]?.checkbox === false){

				"<input type=\"checkbox\" id=\"scales\" name=\"scales\" />";

			}else{

				return "";
			}

		case "email":

			return value[type] ?? "";

		case "number":

			return value[type]?.number ?? "";

		case "phone_number":

			return value[type]?.phone_number ?? "";

		case "rich_text":

			let r_buffer = "";

			for(const rich_text of (value[type] ?? [])){

				r_buffer += getProcessNotionAnnotations(rich_text?.annotations ?? {}, rich_text?.plain_text ?? "") +", ";
			}

			/*
				On enlève le dernier virgule
			*/

			r_buffer = r_buffer.replace(/, $/, "");

			return r_buffer;

		case "place":

			return value[type]?.name ?? "";

		case "unique_id":

			return `${value[type]?.prefix ?? ""} ${value[type]?.number ?? ""}`;

		case "created_time":

			
			if(value[type]?.created_time){

				const date = new Date(value[type]?.created_time);

				return date.toLocaleDateString("fr-FR");

			}else{

				return "";
			}

		default:

			/*
				Cas pour les propriétés non implémentés
			*/
			return "";
	}
}


/*===================================================================================*/

/*
	Attention cette ne rends un résultat que si la child_database n'est pas une vue.
	Ici une vue sur une database est un pointeur vers une database, celui à un ID.
	L' ID d'une vue de database ne permet pas de lire la database. La seule façon pour
	que la fonction marche il faut l'ID d'origine ou créer la base sur la page en question.
*/


async function getChildDatabaseNotionToHtml(block, signal){

	let data = null;

	/*On récupére la Database pour pouvoir avoir accés à data_sources*/
	const askDatabase = await RetrieveDatabase(block.id, signal);

	/*On récupére l' ID de la data_sources obtenue*/
	for(const dbSrc of askDatabase.data_sources){

		/*On récupère tous ligne des data_sources qui sont sur la database*/
		data = await QueryAllDataSourceRows(dbSrc.id, signal);
	}

	let template = "";

	if(!data){

		return template;
	}

	template += `<table border="1">\n`;
	template += `	<tr>\n`;

	/*On récupére les propriétès de la Database*/
	const properties = data[0].properties;

	for(const [key, value] of Object.entries(properties)){

		template += `		<td>${key}</td>\n`;
	}

	template += `	</tr>\n`;

	/*On traite tous les ligne de la Database*/
	for(const row of data){

		template += `	<tr>\n`;

		for(const [key, value] of Object.entries(row.properties)){

			const current_type = value.type;

			const current_value= value[current_type];

			let buffer = "";

			/*
				On vérifie d'abord que current_type du champs properties
				est bien différent de null.

				Note : Refaire un diagnostic pour retomber sur le cas ou
				current_type est null.

			*/
			if(current_type && current_value){

				buffer = processDatabasePropertyType(current_type, current_value);

			}else{

				buffer = "";
			}

			template += `		<td>${buffer}</td>\n`;

		}

		template += `	</tr>\n`;
	}

	template += `</table>\n\n`;

	return template;
}

/*===================================================================================*/

/*
	Il s'agit ici d'une version plus évoluer de la fonction getChildDatabaseNotionToHtml.
	Ici on améliore le rendu d'une child_database.
*/

export async function getChildDatabaseNotionToHtml_F1(block, signal){

	let data = null;

	/*On récupére la Database pour pouvoir avoir accés à data_sources*/
	const askDatabase = await RetrieveDatabase(block.id, signal);

	/*On récupére l' ID de la data_sources obtenue*/
	for(const dbSrc of askDatabase.data_sources){

		/*On récupère tous ligne des data_sources qui sont sur la database*/
		data = await QueryAllDataSourceRows(dbSrc.id, signal);
	}

	let template = "";
	let headerTemplateTitle  = "";
	let headerTemplateStatus = "";
	let infoTemplate = "";

	if(!data){

		return template;
	}

	template += `<div class="grid">\n`;


	for(const row of data){

		template += `	<section class="card">\n`;

		/*
			Lecture de toutes les propriétés d'une ligne
		*/
		for(const [key, value] of (Object.entries(row.properties) ?? {})){

			const current_type = value?.type;

			const current_value= value;

			let buffer = "";

			/*
				On s'assure que current_type et current_value sont 
				bien définies. Une database peut avoir des properties
				sans forcement que les colonnes ai des valeurs. Donc
				on s'assure que c'est bien le cas.
			*/

			if(current_type && current_value){


				buffer = processDatabasePropertyType(current_type, current_value);


				if(current_type === "title"){

					headerTemplateTitle += `<div class="name">${buffer}</div>`;

				}else if(current_type === "status"){

					headerTemplateStatus += `<div class="status">${buffer}</div>`;

				}else{

						infoTemplate += `			<div class="row"><span class="label">${key}</span>${buffer}</div>\n`;
					
				}

			}
		}

		/*Assemblage du template*/

		template += `		<div class="header">\n`;
		template += `			${headerTemplateTitle}\n`;
		template += `			${headerTemplateStatus}\n`;
		template += `		</div>\n`;
		template += `		<div class="info">\n`;
		template += 			infoTemplate;
		template += `		</div>\n`
		template += `	</section>\n`;

		/*On reset pour la ligne suivante*/

		headerTemplateTitle  = "";
		headerTemplateStatus = "";
		infoTemplate = "";
	}

	template += `</div>\n\n`;

	return template;
}


/*===================================================================================*/

function getBookMarkNotiontoHtml(block){

	let template = "";

	const url = block.bookmark.url;

	let caption = "";

	for(const c of block.bookmark.caption){

		caption += getProcessNotionAnnotations(c.annotations, c.plain_text);
	}

	
	template += `<a href="${url}" class="bookmark" target="_blank" rel="noopener noreferrer">\n`;
	template += `	<div class="bookmark-content">\n`;
	template += `		<h3>${caption}</h3>\n`;
	template += `		<span class="bookmark-url">${url}</span>\n`;
	template += `	</div>\n`;
	template += `</a>\n\n`;

	return template;
}

/*===================================================================================*/

function getBulletedListItemNotionToHtml(block){

	let plain_text = "";

	for(const rich_text of block.bulleted_list_item.rich_text){

		plain_text += getProcessNotionAnnotations(rich_text.annotations, rich_text.plain_text);
	}

	return `<li>${plain_text}</li>\n`;
}

/*===================================================================================*/


function getNumberedListItemNotionToHtml(block){

	let plain_text = "";

	for(const rich_text of block.numbered_list_item.rich_text){

		plain_text += getProcessNotionAnnotations(rich_text.annotations, rich_text.plain_text);
	}

	return `<li>${plain_text}</li>\n`;
}

/*===================================================================================*/


function getCalloutNotionToHtml(block){

	let template = "";
	let plain_text = "";

	for(const rich_text of block.callout.rich_text){

		plain_text += getProcessNotionAnnotations(rich_text.annotations ,rich_text.plain_text);
	}

	template += `<diV class="callout">\n`;
	template += `	<span class="callout-icon">${block.callout.icon.emoji}</span>\n`;
	template += `	<div class="callout-content">\n`;
	template +=	`		${plain_text}\n`;
	template += `	</div>\n`;
	template += `</div>\n\n`;

	return template;
}

/*===================================================================================*/

function getEmbedBNotionToHtml(block){

	let template = "";
	let caption  = "";

	const url = block.embed.url;

	for(c of block.embed.caption){

		caption += getProcessNotionAnnotations(c.annotations, c.plain_text);
	}

	template += `<figure>\n`;
	template += `	<a href="${url}">\n`;
	template +=	`		<figcaption>${caption}</figcaption>\n`;
	template += `	</a>\n`;
	template += `</figure>\n\n`; 

	return template;
}


/*===================================================================================*/

function getQuoteNotionToHtml(block){

	let template = "";

	let quote = "";

	for(const rich_text of block.quote.rich_text){

		quote += getProcessNotionAnnotations(rich_text.annotations, rich_text.plain_text);
	}

	template = `<blockquote>${quote}</blockquote>\n\n`;

	return template;
}

/*===================================================================================*/


function getToggleNotionToHtml(block){

	let template ="<details>\n";

	let text = ""; 

	for(const rich_text of block.toggle.rich_text){

		text += getProcessNotionAnnotations(rich_text.annotations, rich_text.plain_text);
	}

	template += " <summary>"+text+"</summary>\n";

	return template;
}


/*===================================================================================*/

function getToDoNotionToHtml(block){

	let template = "";

	/*On vérifie si la tâche est accomplie*/
	const is_checked = block.to_do.checked;

	let text = "";

	for(const rich_text of block.to_do.rich_text){

		text += getProcessNotionAnnotations(rich_text.annotations, rich_text.plain_text);
	}


	if(is_checked){

		template += `<div>\n<label>\n<input type="checkbox" checked disabled>${text}\n</label>\n</div>\n`;

	}else{

		template += `<div>\n<label>\n<input type="checkbox" disabled>${text}\n</label>\n</div>\n`;
	}

	return template;
}

/*===================================================================================*/

function getMeetingNotesNotionToHtml(block){

	/*
		Ici on deux possible soit is_full_page est true ou false.
		Lorsque c'est true il s'agit d'une page à part entière.
		Sinon d'un bloc à l'intérieur d'une autre page.

		Note : Pas d'implémentation tout de suite, des zones d'ombre
		pas encore compris(dans le sens texte).

	*/

	return "";
}

/*===================================================================================*/

/*
	Cette fonction permet de traiter tous les types de block qu'on trouve sur Notion.
	La fonction ne fait que appeler la fonction correspondante au block en question.
*/

async function processBlockNotion(typeBlock, block, signal){

	switch(typeBlock){

		case "paragraph":
			return getParagraphNotionToHtml(block);

		case "heading_1":
			return getHeading1NotionToHtml(block);

		case "heading_2":
			return getHeading2NotionToHtml(block);

		case "heading_3":
			return getHeading3NotionToHtml(block);

		case "heading_4":
			return getHeading4NotionToHtml(block);

		case "table":
			/**/
			return "";

		case "embed":
			return getEmbedBNotionToHtml(block);

		case "video":
			/*
				Pas pour l'instant => Pas d'importance pour la génération 
				de PDF.
			*/
			return "";

		case "unsupported":
			/*Pour un block qui n'est pas pris en charge*/
			return "";

		case "toggle":
			return getToggleNotionToHtml(block);

		case "transcription":
			/*Pas pour l'instant*/
			return "";

		case "to_do":

			return getToDoNotionToHtml(block);

		case "template":

			/*Pas pour l'instant*/
			return "";
		case "table_row":

			return getTableRowNotionToHtml_F1(block);

		case "table_of_contents":
			/*Table des matières => getProcessOCTag*/
			return "";

		case "synced_block":
			/*Pas pour l'instant*/
			return "";

		case "quote":

			return getQuoteNotionToHtml(block);

		case "pdf":
			/*Pas pour l'instant*/
			return "";

		case "numbered_list_item":

			return getNumberedListItemNotionToHtml(block);

		case "link_preview":
			/*
				link_preview c'est juste un lien. Pas d'implémentation
				pour l'instant.
			*/
			return "";

		case "image":

			return getImageNotionToHtml(block);

		case "file":

			/*
				Pour file pas d'implémentation pour l'instant
				Pas d'importance pour la génération de PDF
			*/

			return "";

		case "equation":

			/*
				Pour les équations l'implémentations ce fera après
			*/
			return "";

		case "divider":
			/*
				Traitement implémenter dand getProcessOCTag
			*/
			return "";

		case "column_list":
		/*
			Le traitment sera effecté depuis getBlockNotionToHtml dans getProcessOCTag
			puisque son bloc ne cotient pas de données. Mais peut avoir des enfants(blocks)
		*/
			return "";
		case "column":
		/*
			Le traitment sera effecté depuis getBlockNotionToHtml dans getProcessOCTag
			puisque son bloc ne cotient pas de données. Mais peut avoir des enfants(Blocks)
		*/
			return "";

		case "child_page":

			const result_childPage = await getChildPageNotionToHtml(block, signal);

			return result_childPage;

		case "child_database":

			const result_childDatabase = await getChildDatabaseNotionToHtml_F1(block, signal);

			return result_childDatabase;

		case "callout":

			return getCalloutNotionToHtml(block);

		case "bulleted_list_item":

			return getBulletedListItemNotionToHtml(block);

		case "breadcrumb": 
		/*
			Ne contient pas de donées à être traiter, lu dans Notion.
			Son usage dans page PDF n'aura pas d'importance puisque. 
			Dans Notion il sert:
				- Savoir où se trouve la page dans l'arborescence
				- Naviguer rapidement vers une page parente
				- Comprendre la struture du workspace

			[Note] => Se poser une nouvelle réfléxion d'implémentation
			quant à breadcrumb 

			[Note] => Réfléxion pas besion finalement de l'implémenter
		*/
			return "";

		case "bookmark":

			return getBookMarkNotiontoHtml(block);

		case "meeting_notes":
			
			return getMeetingNotesNotionToHtml(block);

		default:

			return "";
	}
}


/*===================================================================================*/

/*
	Cette fonction va permettre de créer notre modèle template html de la page Notion
	qu'on souhaite générer en PDF.
*/
export async function MakeTemplate(blockID, signal) {

	const htmlTemplate = await getNotionBlockToHtml(blockID, processBlockNotion, signal);

	return htmlTemplate;
}
