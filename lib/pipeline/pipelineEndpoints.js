/************************************************************************************
	Réference utilisé : 

		https://developers.notion.com/reference/status-codes
		https://developers.notion.com/reference/intro => section Endpoints
		https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch

************************************************************************************/

import { get_session } from "@/lib/session";


/*
	Note : Lorsque j'ai update Notion_Version vers 2026-01-12
	certains fontions du pipelineTemplate ont commencé à donner
	des résultat pas correct.
*/

const Notion_Version = "2026-03-11";


/*=================================================================================*/

export async function RetrieveAllBlockChildren(blockID, signal){

	const session = await get_session();

	if(!session){

		throw new Error("RetrieveAllBlockChildren <= An session is requiered!");
	}

	let childrenFound = [];

	let cursor = undefined;

	do {

		const url = new URL(`https://api.notion.com/v1/blocks/${blockID}/children`);

		if(cursor){

			url.searchParams.set("start_cursor", cursor);
		}

		try {

			const response = await fetch(url, {

				signal : signal,
				headers : {
					Authorization : `Bearer ${session.access_token}`,
					"Notion-Version" : Notion_Version
				}
			});

			const askData = await response.json();

			if(!response.ok){

				throw new Error(
				`
					Report :
						[- Status  ]  => ${response.status}
						[- Message ]  => ${askData.message}
				`
				);
			}

			/*
				On fait usage de l'opérateur spread puique tous les blocks non pas
				les même propriété. Donc on privilégie une solution plus robuste.
			*/
			childrenFound.push(...askData.results);

			/*
				On récupère le cursor de pagination puisque puisque l'API Notion ne 
				peut envoyer au maximum que 100 blocks par requête. En gros ça nous
				permet savoir où reprendre la lecture pour la requête suivante.
			*/
			cursor = askData.has_more ? askData.next_cursor : undefined;

		}catch(error){

			throw new Error(`RetrieveAllBlockChildren <= \n${error.message}`);
		}

	}while(cursor);

	return childrenFound;

}


/*=================================================================================*/

async function QueryDataSource(dataSourceID, body = {}, signal){

	const session = await get_session();

	if(!session){

		throw new Error("QueryDataSource <= An session is requiered!");
	}

	try {

		const response = await fetch(
			`https://api.notion.com/v1/data_sources/${dataSourceID}/query`,
			{
				method : "POST",
				signal : signal,
				headers : {
					Authorization : `Bearer ${session.access_token}`,
					"Notion-Version" : Notion_Version,
					"Content-Type" : "application/json",
				},
				body : JSON.stringify(body)
			}
		);

		const askData = await response.json();

		if(!response.ok){

			throw new Error(
			`
				Report :
					[- Status  ] => ${response.status}
					[- Message ] => ${askData.message}
			` 
			);
		}

		return askData;

	}catch(error){

		throw new Error(
		`
			QueryDataSource <= \n${error.message}
		`
		);
	}
}

/*=================================================================================*/

export async function QueryAllDataSourceRows(dataSourceID, signal){


	let dataSourceRows = [];

	let cursor = undefined;

	/*
		Pour ici pareil que pour la méthode RetrieveAllBlockChildren la seule chose qui va 
		différer entre lles deux et la metode. Ici POST, ce qui implique qu'on définisse le 
		body.   
	*/

	const body = {page_size : 100, start_cursor : cursor};

	do {

		try{

			const query = await QueryDataSource(dataSourceID, body, signal);

			dataSourceRows.push(...query.results);

			cursor = query.has_more ? query.next_cursor : undefined;

		}catch(error){

			throw new Error(`QueryAllDataSourceRows <= \n${error.message}`);
		}

	}while(cursor);

	return dataSourceRows;
}


/*=================================================================================*/


export async function RetrieveDatabase(databaseID, signal) {


	const session = await get_session();

	if(!session){

		throw new Error("RetrieveDatabase <= An session is requiered!");
	}

	try{

		const response = await fetch(
			`https://api.notion.com/v1/databases/${databaseID}`,
			{
				method : "GET",
				signal : signal,
				headers : {
					Authorization : `Bearer ${session.access_token}`,
					"Notion-Version" : Notion_Version,
					"Content-Type" : "application/json"
				}
			}
		);

		const askData = await response.json();

		if(!response.ok) {

			throw new Error(
			`
				Report :
					[ - Status  ] => ${response.status}
					[ - Message ] => ${askData.message}
			` 
			);
		}

		return askData;

	}catch(error){


		throw new Error(
		`
			RetrieveDatabase <= \n${error.message}
		`
		);
	}
}



/*=================================================================================*/

export async function RetrievePage(pageID, signal){

	const session = await get_session();

	if(!session){

		throw new Error("RetrievePage <= An session is requiered!");
	}

	try{

		const response = await fetch(
			`https://api.notion.com/v1/pages/${pageID}`,
			{
				method : "GET",
				signal : signal,
				headers : {
					Authorization : `Bearer ${session.access_token}`,
					"Notion-Version" : Notion_Version,
					"Content-Type" : "application/json"
				}
			}
		);

		const askData = await response.json();

		if(!response.ok){

			throw new Error(
			`
				Report :
					[ - Status  ] => ${response.status}
					[ - Message ] => ${askData.message}
			`
			);
		}

		return askData;

	}catch(error){

		throw new Error(
		`
			RetrievePage <= \n${error.message}
		`
		);
	}
}


/*=================================================================================*/

export async function RetrieveBlock(blockID, signal){

	const session = await get_session();

	if(!session){

		throw new Error("RetrieveBlock <= An session is requiered!");
	}

	try{

		const response = await fetch(
			`https://api.notion.com/v1/blocks/${blockID}`,
			{
				method : "GET",
				signal : signal,
				headers : {
					Authorization : `Bearer ${session.access_token}`,
					"Notion-Version" : Notion_Version,
					"Content-Type" : "application/json"
				}
			}
		);

		const askData = await response.json();

		if(!response.ok){

			throw new Error(
			`
				Report :
					[ - Status  ] => ${response.status}
					[ - Message ] => ${askData.message}
			`
			);
		}

		return askData;

	}catch(error){

		throw new Error(
		`
			RetrieveBlock <= \n${error.message}
		` 
		);
	}
}

