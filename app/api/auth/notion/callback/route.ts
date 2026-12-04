"use server";

import { NextRequest, NextResponse } from "next/server";
import { app_url, get_env } from "@/lib/environment";
import { encrypt, gen_hash_session_id, gen_session_id } from "@/lib/crypto";
import { insert_session } from "@/lib/database";
import { type Stored_Tokens, SESSION_COOKIE } from "@/lib/utils";




export async function GET(request : NextRequest){

	/*Récupération des paramètres obligatoires pour l'opération d'échange*/
	const url = new URL(request.url);
	const code = url.searchParams.get("code");
	const state_retrieve = url.searchParams.get("state");
	const state_save = request.cookies.get("notion_oauth_state")?.value;
	const oauth_error = url.searchParams.get("error");


	/*Option de secours si jamais */
	const process_fail = (msg_fail: string) => {

		/*L'URL de retour en cas de fail*/
		const home = new URL("/", app_url());

		/*
			On définit l'erreur pour voir la voir une fois rediriger sur "/".
			Il nous suffit de visualiser l'URL pour touver auth_error et son 
			message de fail. 
		*/
		home.searchParams.set("auth_error", msg_fail);

		/*
			On demande la redirection de l'URL home  
		*/
		const home_response = NextResponse.redirect(home);

		/*
			On supprime notion_auth_state des cookies puisque
			l'échange à échouer. Donc unitle de garder.
		*/
		home_response.cookies.delete("notion_oauth_state");

		return home_response;

	};

	/*
		On s'assure que la redirection faite par Notion arrive bien à terme.
		Pour cela on commence par vérifier si auth_error est présent dans url. 
	*/
	if(oauth_error){
		return process_fail("authorization_cancelled");
	}


	/*
		Cas 1. Si le code qu'on doit recevoir de la part de Notion n'est pas 
		présent(définit).

		Cas 2. Si State n'est pas définit

		Cas 3. Si State qu'on a enregistré dans les cookies avec notion_auth_state
		on a pas pu le récupérer

		Cas 4. Si l'état qu'a récupèrer de l'URL est différent de celui qu'on a
		enregistré avec notion_auth_state

		Donc la seule manière de passer est que tout simplement les cas soit à
		false. Sinon alors un problème.

	*/

	if(!code || !state_retrieve || !state_save || state_retrieve !== state_save){
		return process_fail("invalid_oauth_state");
	}

	try{

		const client_id = get_env("NOTION_CLIENT_ID");
		const client_secret = get_env("NOTION_CLIENT_SECRET");
		const basic = Buffer.from(`${client_id}:${client_secret}`).toString("base64");

		/*
			On appel Notion pour obtenir notre access_token et un refresh_token qui servira pour 
			le rafraîchissement de l'access_token, lorsque ce dernier expirera. Pour on va faire
			usage du code qu'on a obtenu de la part de Notion pour demander notre access token.
		*/
		const token_response = await fetch(
			"https://api.notion.com/v1/oauth/token",
			{
				method: "POST",
				headers: {
					Authorization: `Basic ${basic}`,
					"Content-Type": "application/json",
					Accept: "application/json"
				},
				body: JSON.stringify(
					{
						grant_type : "authorization_code",
						code, /*code envoyer par Notion*/
						redirect_uri: get_env("NOTION_REDIRECT_URI")
					}

				),
				cache: "no-store"
			}
		);

		const token_data = await token_response.json();

		if(!token_response.ok || !token_data.access_token || !token_data.refresh_token){
			return process_fail("token_exchange_failed");
		}

		/*
			On attribue un ID de session pour l'access_token obtenu. Ici ID est générer.
		*/
		const session_id = gen_session_id();

		const tokens : Stored_Tokens = {
			access_token: token_data.access_token,
			refresh_token: token_data.refresh_token,
			expires_at: Date.now() + (token_data.expires_in ?? 3600) * 1000, /*Durée de vie de notre access_token*/
			workspace_name: token_data.workspace_name ?? "Notion Space" 
		};

		/*
			On enregistre l'ID de la session et le champs tokens dans la base de 
			l'application.
		*/
		insert_session(
			gen_hash_session_id(session_id), 
			encrypt(JSON.stringify(tokens)),
			tokens
		);

		/*
			On prépare notre redirection verrs "/". Afin que la route /api/notion/status
			soit appeler et vérifier que notre session est bien enregistré dans la base
			de données.
		*/
		const response = NextResponse.redirect(new URL("/", app_url()));

		/*
			On assigne notre session_id au cookie du nom SESSION_COOKIE.
			Ce cookies permet maintenir une session pendant une durée 
			maximale de 1 mois. Le seul moyen de le supprimer et tout
			simplement d'appuyer le button déconnecter de la page d'
			acceuil si on est connecté. Donc même lorsque le serveur
			ne tourne plus le cookie va rester. Donc une session active 
		*/
		response.cookies.set(
			SESSION_COOKIE, 
			session_id,
			{
				httpOnly: true,
				secure: process.env.NODE_ENV === "production",
				sameSite: "lax",
				path: "/",
				maxAge: 60 * 60 * 24 * 30 /*Duréé 1 mois*/
			}
		);

		/*
			Arriver ici cela signifie l'échange c'est bien passer du code. Donc
			il nous reste tout simplement à supprimer cette état et sa valeur des
			cookies. 
		*/
		response.cookies.delete("notion_oauth_state");

		
		return response;

	} catch {

		return process_fail("oauth_server_error");
	}
}

