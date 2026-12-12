import { get_session } from "@/lib/session";
import { notion_api, type Notion_Page } from "@/lib/utils";
import { get_env } from "@/lib/environment";



/*****************************************************************************************
 
	Ref : 
		-https://developers.notion.com/reference/intro
		-https://github.com/DNTtlse3/Notion-connector/blob/main/apps/web/lib/api-client.ts
		-https://developers.notion.com/reference/post-search

*****************************************************************************************/



/*=======================================================================================*/

function rich_text_to_string(input : unknown) : string {

	if(!Array.isArray(input)){

		return "";
	}


	return input.map((item : any) => item?.plain_text ?? "").join("");
}

/*=======================================================================================*/

export function get_page_title(page : Notion_Page) : string {

	const properties = page.properties ?? {};

	for(const property of Object.values(properties) as any[]){

		if(property?.type === "title" && Array.isArray(property.title)){

			return rich_text_to_string(property.title) || "Untitled page";

		}
	}

	return page.title ?? "Untitled page";
}


/*=======================================================================================*/


export async function search_pages(): Promise<Notion_Page[]>{

	/*
	 * Note :
			Pour la recherche des pages la pagination est de 100 blocks.
			Limite imposer par Notion API.

	*/

	const data = await notion_fetch<{results : Notion_Page[]}>(
		"/search", {
			method : "POST",
			body: JSON.stringify({
				filter:{ property: "object", value: "page"},
				page_size: 100,
				sort: {direction: "descending", timestamp: "last_edited_time"}
			})
		});

	return data.results ?? []; 
}


/*=======================================================================================*/

/*
	Note : 
		Pour la constrution du pipeline utiliser notion_fetch

	Décision : 
		Finalement pour le pipeline la contruction se fera sans 
		la fonction notion_fetch.

	Motif : 
		Risque de rendre la fonction plus complexe si on souhaite
		les diffférents de type de endpoint qu'on va utiliser sur 
		le pipeline. Le problème vient du fait qu'il à chaque fois
		réadapté ${notion_api}${path} et tous les endpoints de l'
		API Notion ne suivent la même forme. Donc on a éviter de 
		créer une usine à gaz.
	
*/

export async function notion_fetch<T>(path : string, init : RequestInit = {}) : Promise<T> {
	
	/*
		On demnade d'obtenir la session qui est crée lorsque l'intégration de Notion
		est bien abouti.
	*/
	const session = await get_session();

	if(!session){

		throw new Error("notion_fetch <= Unbale to get a session.\n");
	}

	try {

		const notion_api_version = get_env("NOTION_API_VERSION");

		const response = await fetch(`${notion_api}${path}`, {
			...init,
			headers: {
				Authorization: `Bearer ${session.access_token}`,
				"Notion-Version": notion_api_version,
				"Content-Type": "application/json",
				...init.headers
			},
			cache: "no-store"
		});

		if(!response.ok){

			throw new Error(`[NOTION_API_ERROR] <= ${response.status}\n`);
		}

		return response.json() as Promise<T>;

	} catch (error ) {
		
		if(error instanceof Error){

			throw new Error(`notion_fetch <= ${error.message}\n`);

		}else{

			throw new Error("notion_fetch <= An error occured\n");
		}
	}
}
