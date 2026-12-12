"use server";

import puppeteer, { Browser } from "puppeteer";

/*************************************************************
 
	Référence :
		- https://pptr.dev/category/introduction

**************************************************************/


export async function generatePDF(html : string, aborted?: boolean | null){

	let browserEngine : Browser | null = null;

	try{

		/*
			Les if qui se répetent à plusieurs, et la solution la rapide qui
			était la plus évidente et simple à mettre en place, à savoir une
			chance sur 3 d'avoir la possibilté d'arrêter le processus qui est
			lancé. C'est comme une champ du mine, plus t'avance plus les probabiltés
			de mort deviennet évidente et se font ressentir. Voilà le pourquoi du
			comment des if.
		*/

		if(aborted){

			throw new Error("generatePDF <= Gereation cancelled");
		}
		
		browserEngine = await puppeteer.launch();

		if(aborted){

			throw new Error(" <= generatePDFGereation cancelled");
		}

		const page = await browserEngine.newPage();

		if(aborted){

			throw new Error("generatePDF <= Gereation cancelled");
		}

		await page.setContent(html, {
			waitUntil : "load"
		});


		if(aborted){

			throw new Error("generatePDF <= Gereation cancelled");
		}
		
		/*Configuration pour la génération du PDF*/
		await page.pdf({
			path:"public/report.pdf",
			format: "A4",
			printBackground: true,
			margin:{
				top :"10mm",
				right:"15mm",
				bottom:"10mm",
				left:"15mm"
			}
		});

		await browserEngine?.close();

	}catch(error){

		if(error instanceof Error){

			throw new Error(`generatePDF <=\n ${error.message}`);

		}else{

			throw new Error("generatePDF <=\n An error occured");
		}
		
	}finally{

		/*
			Quoi qu'il arrive on s'assure toujours que si il existe une instance de browserEngine
			on l'arrête afin de pouvoir libérer les ressources utlisés.
		*/
		browserEngine?.close();
	}

}

