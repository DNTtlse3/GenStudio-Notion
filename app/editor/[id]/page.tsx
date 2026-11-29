"use client";

import { use, useState, useMemo } from "react";
import Editor from "@monaco-editor/react";
import styles from "./editor.module.css";
import { BsFillHouseFill } from "react-icons/bs";
import Link from "next/link"


export default function EditorPage({params}:{ params: Promise<{id:string}>}){


	/*
		ID de la page Notion qui va être utilisé pour la génération de la page
		en PDF
	*/
	const { id } = use(params);

	/**/
	//const [content, setContent] = useState("");

	/*
		useState l'éditeur qui est courant
	*/
	const [isHtml, setIsHtml ] = useState<"html" | "css">("html");


	/*
		usSate pour les contenues de l'éditeur CSS et HTML

		Note : Mettre en place un système de persistance des données lues => (Sujet à réflexion)
	*/
	const [html, setHtml] = useState("<html></html>");
	const [css, setCss] = useState(".body{}");

	/*
		On met en cache à chaque re-calcul provoquer par les useState
	*/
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


	return (

		<div>

			{/*Option de secours pour le retour vers la page d'acceuil. Defois le button retour du navigateur
			 a tendance à ne pas éxécuter le retour vers la page d'acceuil.

			 Note : Trouver la cause et fixer le bugs
			*/}
			<Link href="/">
				<BsFillHouseFill size={25}/>
			</Link>

			<div className={styles.shellBoard}>
			<div className={styles.globalContainer}>

				{/*=============================================================================================*/}

				<div className={styles.topButtons}>	
					<div className={styles.tabButton}>
						<button
							className={isHtml === "html" ? styles.currentLanguage : styles.notCurrent}
							onClick={() => setIsHtml("html")}
						>
							template.html
						</button>

						<button
							className={isHtml === "css" ? styles.currentLanguage : styles.notCurrent}
							onClick={() => setIsHtml("css")}
						>
							style.css
						</button>
					</div>

					<div className={styles.spacer}></div>

					{/*Button pour générer le pdf si le résultat obtenue dans l'édietur convient à l'utilisateur*/}
					<button
						className={styles.compileButton}
						
					>
						Compile
					</button>
				</div>

				{/*=============================================================================================*/}
				<div className={styles.editPrevContainer}>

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

					<div className={styles.preview}>
						<iframe
							title="preview"
							srcDoc={preview}
							sandbox="allow-scripts"
							className={styles.iframeConfig}
						/>
					</div>

				</div>

				{/*=============================================================================================*/}

			</div>			
			</div>
		</div>
	);
}