"use client";

import { useEffect, useState } from "react";
import styles from "./specific.module.css";
import { type Page_Native_Struct} from "@/lib/utils";
import { BsFileRichtext, BsEyeFill } from "react-icons/bs";
import { useRouter } from "next/navigation";
import Link from "next/link";

/*********************************************************************************
 * 
 * Référence : 
 * 	-https://vercel.com/templates/next.js
 * 	-https://nextjs.org/
 * 	-https://react.dev/reference/react/hooks
 * 	-https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch
 * 	-https://react-icons.github.io/react-icons/icons/bs/
 * 	-https://github.com/css-modules/css-modules
 * 
 * *******************************************************************************/



export default function HomePage() {

	/*
		Permet lorsque on fait retour depuis la page editor de
		revennir à notre page précédente.

		Note : Le problême persiste toujours meême avec router.
	*/
	const router = useRouter();

	const [isNotionConnected, setIsNotionConnected] = useState(false);

	const [workspace, setWorkspace] = useState("");

	const [pages, setPages] = useState<Page_Native_Struct[]>([]);

	const [isLoading, setIsLoading] = useState(true);

	const [message, setMessage] = useState("");

	async function load_pages(){

		setIsLoading(true);
		
		try {

			/*
				On s'assure que nous avons bien un session de connexion, c'est-à-dire
				que l'intégration Notion c'est bien passé et l'échange du code avec
				l'access_token a bien réussi
			*/
			const status_response = await fetch(
				"/api/notion/status",
				{ cache: "no-store" }
			);

			const status = await status_response.json();

			/*
				On récupère l'état de la session en cours et le nom du workspace qui vient
				d'être intégrer dans la session en cours.
			*/
			setIsNotionConnected(Boolean(status.connected));
			setWorkspace(status.workspace_name || "");

			if(status.connected){


				/*On récupère les pages qui sont dans l'intégration de la session*/
				const pages_response = await fetch(
					"/api/notion/pages",
					{ cache: "no-store" }
				);


				const result = await pages_response.json();

				if(!pages_response.ok){

					throw new Error(`load_pages <= ${result.error}\n` || "Unable to load pages\n");
				} 

				/*
					On test ce que nous avons obtenu afin d'éviter d'avoir
					undefinied.
				*/
				setPages(result.pages ?? []);

			}else{

				setPages([]);
			}

		} catch (error){

			setMessage(error instanceof Error ? `load_pages <= ${error.message}\n` : "load_pages <= An error occured\n");

		} finally{

			setIsLoading(false);
		}
	}

	/*À chaque qu'on recharge et que les hooks sont remis à leur valeurs par d'origine*/
	useEffect(() => { load_pages(); }, []);

	async function connect_to_notion(){
		window.location.href = "/api/auth/notion/connect";
	}

	async function disconnect_from_notion(){

		setMessage("");

		await fetch(
			"/api/auth/notion/disconnect",
			{ method : "POST" }
		);

		setIsNotionConnected(false);
		setWorkspace("");
	}

	
	return (

		<main className={styles.shellBoard}>

			<header className={styles.topbar}>

				<a className={styles.nameApp} href="/">Gen<span>Studio</span></a>

				<div className={styles.headerRight}>

					<span className={`${styles.status} ${isNotionConnected ? styles.online : ""}`}>
						<i />{isNotionConnected ? "Connected" : "Not connected"}
					</span>

					{isNotionConnected && 
						<button className={styles.disconnectButton} onClick={disconnect_from_notion}>
							Disconnect
						</button>}
				</div>
			</header>

			{/*Section : Introduction et button pour connecter Notion*/}
			{/*=============================================================================================*/}
			<section className={styles.intro}>
				<p className={styles.sectionTitle}>Documetary Section</p>
				<h1> Your Notion pages,<br/><span>are ready to be exported.</span></h1>
				<p className={styles.subtitle}>
					Find your Notion pages and turn then into clean documents with just a few clicks.
				</p>

				{!isNotionConnected && 
					<button className={styles.connectButton} onClick={connect_to_notion}>
						Connect Notion
					</button>
				}

				{isNotionConnected && 
					<p className={styles.worskspace}>
						Connected Space : <strong>{workspace || "Notion"}</strong>
					</p>
				}
			</section>
			{/*=============================================================================================*/}

			{/*Section : Affichage des pages trouvés */}
			<section className={styles.content}>
				<div className={styles.sectionHeading}>
					<div>
						<p className={styles.sectionTitle}>
							Library
						</p>
						<h2>
							Notion Pages
						</h2>
					</div>

					{isNotionConnected && 
						<button className={styles.refresh} onClick={load_pages}>
							refresh
						</button>
					}
				</div>

				{message && 
					<p className={styles.error}>
						{message}
					</p>
				}

				{isLoading ? <div className={styles.empty}><div className={styles.spinner}></div>Loading...</div> :
					!isNotionConnected ?
						<div className={styles.empty}>
							<div className={styles.emptyIcon}>
								N
							</div>
							<h3>Connect your Notion Account</h3>
							<p>
								Pages shared using the integration will appear here.
							</p>
						</div> : 
						pages.length === 0 ?
							<div className={styles.empty}>
								<h3>No page found</h3>
								<p>Please check that you have authorized acess to pages.</p>
							</div> :
								
								<div className={styles.pageList}>
									{
										pages.map((page) =>(

											<article className={styles.pageCard} key={page.id}>
												<div className={styles.pageIcon}><BsFileRichtext size={30}/></div>
												<div className={styles.pageInfo}>
													<h3>{page.title}</h3>
													<p>
														{page.last_edited_time ? 
															`Last updated on ${new Date(page.last_edited_time).toLocaleDateString("fr-FR")}` : "Notion page"
														}
													</p>
												</div>
												<div className={styles.actions}>
													<a className={styles.visualize} href={page.url} target="_blank" rel="noopener noreferrer">
														<BsEyeFill color="lightcoral" size={20}/>
													</a>

													<Link
														href={`/editor/${page.id}`}
													>
														<button 
															className={styles.generateButton} 
														>
															Generate PDF
														</button>
													</Link>
												</div>
											</article>
										))
									}
								</div>
				}
			</section>
			{/*=============================================================================================*/}

			<footer className={styles.footer}>
				GenStudio
			</footer>
		</main>

	);

}

