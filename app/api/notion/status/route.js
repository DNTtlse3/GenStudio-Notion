"use server";

import { NextResponse } from "next/server";
import { get_session } from "@/lib/session";

export async function GET(){
	
	try{

		/*
			On regarde si il y'a une session qui est déja exitante.
			C'est le cas lorsque on déconnecte pas l'intégration.

			Dans ce cas on la récupère.
		*/
		
		const genStudio_session = await get_session();

		return NextResponse.json({
			connected: Boolean(genStudio_session),
			workspace_name: genStudio_session?.workspace_name ?? null
		});

	} catch {

		/*
			Si aucune session n'est trouvé
		*/
		return NextResponse.json({
			connected: false,
			workspace_name: null
		});
	}
}