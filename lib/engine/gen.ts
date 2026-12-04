"use server";

/*************************************************************
 
	Référence :
		- https://pptr.dev/category/introduction

**************************************************************/



import puppeteer, { Browser } from "puppeteer";

export async function generatePDF(html : string, aborted?: boolean | null){

	let browserEngine : Browser | null = null;

	try{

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

	}catch(error : unknown){

		if(error instanceof Error){

			throw new Error(`generatePDF <=\n ${error.message}`);

		}else{

			throw new Error("generatePDF <=\n An error occured");
		}
		
	}finally{

		browserEngine?.close();
	}

}

