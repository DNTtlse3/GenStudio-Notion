"use client";

import { use, useState, useMemo, useEffect, useRef } from "react";
import Editor from "@monaco-editor/react";
import styles from "./editor.module.css";
import { BsFillHouseFill } from "react-icons/bs";
import Link from "next/link";
import { get_session } from "@/lib/session";
import { MakeTemplate } from "@/lib/pipeline/pipelineTemplate.js"; 
import { SpinnerCss } from "@/lib/utils";
import { generatePDF } from "@/lib/engine/gen";
import { getCssTemplateGenPDF } from "@/lib/pipeline/pipelineUtils";
import { redirect } from "next/navigation";
import { AI_ImproveDoc } from "@/lib/ollama/ai";


/*
	Note : Code non stable
*/


export default function EditorPage({params}:{ params: Promise<{id:string}>}){


	useEffect(() => {

		async function check(){ 

			const session = await get_session();

			if(!session){

				redirect("/");
			}
		};

		check();

	},[]);


	/*
		ID de la page Notion qui va être utilisé pour la génération de la page
		en PDF via des fetching sur l'API Notion. 
	*/
	const { id } = use(params);

	/*
		Nos variables de l'état courant
	*/
	const [isHtml, setIsHtml ] = useState<"html" | "css">("html");

	/*Pour savoir si on charge un page*/
	const [loading, setLoading] = useState(false);

	/*Pour avoir la main sur le fetching*/
	const controllerRefFetch = useRef<AbortController | null>(null);

	/*Pour avoir la main sur la génération*/
	const controllerRefGen = useRef<AbortController | null>(null);

	/*Pour l'état de la génération*/
	const [genRun, setGenRun] = useState(false);

	/*Pour blocker la génération*/
	const [blockGen, setBlockGen] = useState(false);

	/*Pour demander à l'IA de faire des améliorations*/
	const [askAI, setAskAI] = useState(false);



	/*Variables où sont seront stockés les données qui sont fetchés*/
	const [html, setHtml] = useState("<p>Appuyer sur <strong>Fetch Page</strong> pour charger la page sélectionnée</p>");
	const [css, setCss] = useState("");


	const startFetching = async () =>{

		controllerRefFetch.current = new AbortController();

		/*
			On le met à true afin de désactiver les button clear et compile
		*/
		setLoading(true);


		/*
			On affiche un spinner de rechargment pendant l'attente de la 
			récupération de le page.
		*/
		setHtml("<div class=\"spinner\"></div>\n<h3>Loading...</h3>\n");

		setCss(SpinnerCss());

		let htmlTemplate = "";

		try{

			/*
				On définit "un signal" si jamais on veut arrêter l'opération de
				fetching.

				Récupération de la page grâce à son ID.
			*/
			htmlTemplate = await MakeTemplate(id, controllerRefFetch.current.signal);

			/*
				Récupération des codes css déjà définies pour certains type de 
				block Notion dont le rendu est réadapté, c'est le cas pour les
				child_database, etc...
			*/
			let css = getCssTemplateGenPDF(); 

			/*
				Injection sur les hooks useSate 
			*/
			setHtml(htmlTemplate);
			setCss(css);

			/*On donne approbation pour générer le PDF*/
			setBlockGen(false);

		}catch(error){

			/*
				Si un problème se passe lors du fecthing d'une page on capture 
				le problème, et on l'envoie sur le preview.
			*/

			if(error instanceof DOMException && error.name === "AbortError"){

				htmlTemplate += `<h3>${error.name}</h3>\n`
				htmlTemplate += `<h3 style=\"color:red\">${error.message}</h3>\n`

			}else if(error instanceof Error){

				htmlTemplate = `<h3 style=\"color:red\">${error.message}</h3>\n`;

			}else{

				htmlTemplate = "<h2 style=\"color:red\">An error is occured</h2>\n";
			}


			setHtml(htmlTemplate);

			setCss("");

			/*
				On désactive le button de génération si jamais un problème survient
				Peut être volonté de l'utlisateur ou problème survenue.
			*/
			setBlockGen(true);

		}finally{
			/*
				Quelle soit la situation on doit s'assurer que loading soit à false,
				mais controllerRefFetch.current soit null. Afin de pouvoir refaire un autre
				fetching sans soucis.
			*/
			setLoading(false);
			controllerRefFetch.current = null;
		}		
	}


	const cancelFetching = (event : React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => {

		const confirmed = window.confirm("Do you want to cancel the fetching that is progress ? ");

		if(!confirmed){

			/*
				Avec event.preventDefault(), lorsqu'on appuie sur annuler de de la petite
				fenêtre nous disant si on souhaite annuler le fetching en cours, on obtient
				un comportment plus stable. Le navigateur n'a pas tendance à nous renvoyer 
				vers la page d'acceuil("/"), Ce qui était le cas sans cette nouvelle astuce.
			*/
			event.preventDefault();
			return;
		}

		controllerRefFetch.current?.abort();
	}

	/*Fonction pour générer notre PDF*/
	const genPdf = async (preview : string) => {

		controllerRefGen.current = new AbortController();

		try{

			const reponse = await fetch(`/editor/${id}/generate`,{ method : "POST"});

			if(!reponse.ok){

				throw new Error("genPdf <= Unauthorized\n");
			}


			setGenRun(true);
			/*
				Envoyer controllerRefGen.current.signal côté fait gronder le serveur.
				Puisque Ici nous sommes côté client et envoyer un signal est considérer
				comme une référence, car un AbortSignal créé côté navigateur est une 
				référence client qui ne peut pas être utilisée directement sur le serveur

				Comme dit le proverbe. Je cite "Tous les chemins méne à Rome".
				L'astuce ici est tout simplement d'envoyer le booléen 
				controllerRefGen.current.signal?.aborted directement à notre 
				fonction genretePDF. 

			*/
			await generatePDF(preview, controllerRefGen.current.signal?.aborted);

		}catch(error){

			if(error instanceof Error){

				setHtml(`<h3 style=\"color:red\">${error.message}</h3>\n`);
			}	

			/*
				On bloque l'opération de génération tant que il n'y a pas
				de nouveau un Fetch Page. Puisque il s'agit d'une volonté 
				de l'utilisateur ou problème survenu.
			*/
			setBlockGen(true);

		}finally{

			setGenRun(false);

			controllerRefGen.current = null;
		}

	}

	const cancelGen = (event : React.MouseEvent<HTMLButtonElement | HTMLAnchorElement>) => {

		const confirmed = window.confirm("Do you want to cancel the generating that is progress ? ");

		if(!confirmed){
			event.preventDefault();
			return;
		}

		controllerRefGen.current?.abort();
	}

	/*On met en cache à chaque re-calcul provoquer par les useState*/
	const preview = useMemo(() => {
		return `<!DOCTYPE html>
				<html>
					<head>
						<style>
							${css}
						</style>
					</head>
					<body>
						${html}
					</body>
				</html>
		`; 
	},[html, css]);

	/*
		Pour éviter de compiler du vide, exécuter uniquement lorsque
		la dépendences html change.
	*/
	useEffect(() =>{

		const result = html.replace(/\s+/g, " ").trim();

		if(result.length === 0){

			setBlockGen(true);

		}

		/*
			Pour imposer à l'utilisateur de refaire un nouveau Fetch Page
			pour que blockGen divienne false, si jamais il efface tout le
			contenu fetcher.
		*/

	},[html]);


	const ollamaAI = async () => {

		async function AI(){

			try{

				setAskAI(true);

				const dataGen = await AI_ImproveDoc(html, css);

				if(!dataGen.html || !dataGen.css){

					throw new Error("Ollama failed\n");
				}

				setHtml(dataGen.html);
				setCss(dataGen.css);

			}catch(error){

				if(error instanceof Error){

					setHtml(`<h3 style=\"color:red\">${error.message}</h3>\n`);

				}else{

					setHtml(`<h3 style="color:red">Ollama failed</h3>\n`);
				}

				setBlockGen(true);

			}finally{

				setAskAI(false);
			}

		}

		await AI();

	};


	return (
		<div className={styles.globalContainer}>
			<nav className={styles.shellBoardNav}>
				<div className={styles.spacerNav}>
					<Link 
						href="/"
						onClick={(event) => {
							/*
								Si loading ou genRun est true. Sinon sans la condition à 
								chaque fois qu'on appuie sur Home la petite fenêtre vas 
								apparaître.
							*/
							if(loading){ 
								cancelFetching(event);

							}else if(genRun){
								cancelGen(event);
							}

						}} 
					>
						<BsFillHouseFill size={25}/>Home
					</Link>

					<button
						className={styles.loadPage}
						onClick={startFetching}
						disabled={loading || genRun || askAI}
					>
						Fetch Page
					</button>
					{/*On cache les buttons clear et compile, si loading est true*/}
					{!loading &&
					<>  
						<button
							className={styles.clearButton}
							onClick={() => {setHtml(""); setCss("");}}
							disabled={loading || genRun || askAI}
						>
							Clear
						</button>
						{/*Le button compile est disponible ssi y'a pas de génération en cours ou les conditions de génération sont
						   respectées.
						*/}
						<button
							className={styles.compileButton}
							disabled={loading || genRun || blockGen || askAI}
							onClick={() => {genPdf(preview)}}
						
						>
							Compile
						</button>

						<button
							className={styles.clearButton}
							onClick={ollamaAI}
							disabled={genRun || askAI}
						>
							AI
						</button>
					</>
					}
					{/*On affiche le button stop qui permet d'arrêter le Fetch Page*/}
					{loading &&
						<button
							className={styles.clearButton}
							onClick={(event) => {cancelFetching(event)}}
						>
							Stop
						</button> 
					}
				</div>
			</nav>

		<div className={styles.globalContainerEditPrev}>

			<div className={styles.shellBoardEditor}>

				<div className={styles.globalContainer}>

					{/*=============================================================================================*/}

					<div className={styles.topButtons}>	
						{/*Button qui permettent de changer d'éditeur*/}
						<div className={styles.tabButton}>
							<button
								className={isHtml === "html" ? styles.currentLanguage : styles.notCurrent}
								onClick={() => setIsHtml("html")}
							>
								html
							</button>

							<button
								className={isHtml === "css" ? styles.currentLanguage : styles.notCurrent}
								onClick={() => setIsHtml("css")}
							>
								css
							</button>
						
						</div>
					
					</div>

					{/*Affichge de l'éditeur qui est choisie*/}

					<div className={styles.editor}>
						{isHtml === "html" && (
							<div className={styles.editor}>
                    			<Editor
                        			height="85vh"
                        			width="95vh"
                        			language="html"
                        			theme="vs-light"
                        			value={html}
                        			onChange={(value) => setHtml(value ?? "")}
                    			/>
                			</div>
                		)}

                		{isHtml === "css" && (
                			<div className={styles.editor}>
                    			<Editor
                        			height="85vh"
                        			width="95vh"
                        			language="css"
                        			theme="vs-light"
                        			value={css}
                        			onChange={(value) => setCss(value ?? "")}
                    			/>
                    		</div>
                		)}

					</div>
				</div>
			</div>
			{/*La zone d'affichage de la page qui est récupérer sous forme de html*/}
			<div className={styles.shellBoardPreview}>

				<div className={styles.preview}>
					<iframe
						title="preview"
						srcDoc={preview}
						sandbox="allow-scripts"
						className={styles.iframeConfig}
					/>
				</div>
			</div>

		</div>

	</div>				
	);
}