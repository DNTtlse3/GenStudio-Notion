"use server";


import { NextResponse } from "next/server";
import { get_session } from "@/lib/session";
import { get_page_title, search_pages } from "@/lib/notion";

export async function GET(){

	try{

		/*
			D'abord on cherche à savoir si il y'a bien une session.
		*/

		const askSession = await get_session();

		if(!askSession){

			return NextResponse.json(
				{ error: "A Notion connection is required" },
				{ status: 401}
			);
		}

		/*
			On récupère les pages partagés dans l'intégrations via les propriétés 
			ci-dessous.
		*/
		const pages_found = await search_pages();

		const pages = pages_found.map((page) =>({
			id: page.id,
			title: get_page_title(page),
			url: page.url,
			last_edited_time: page.last_edited_time
		}));

		return NextResponse.json({ pages });

	} catch {

		return NextResponse.json(
			{error: "Unable to retrieve Notion pages."},
			{status: 500}
		);
	}
}