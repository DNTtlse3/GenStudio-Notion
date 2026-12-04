import { get_env } from "@/lib/environment";

/****************************************************************
 * Référence :
 * 	- https://nextjs.org/docs/app/api-reference/config/next-config-js/allowedDevOrigins
 * 
 ****************************************************************/


export function allowed_origin(req : Request) : boolean {

	var approbation : boolean = false;

	const current_origin  = req.headers.get("origin");

	try{
		
		/*
			Origin attendue
		*/
		const real_origin_app = get_env("APP_URL");

		if(!(current_origin && real_origin_app)){

			return approbation;
		}

		
		try{

			approbation = (new URL(current_origin).origin == new URL(real_origin_app).origin);

		} catch {

			approbation = false;
		}

		return approbation;

	} catch(error) {

		if(error instanceof Error){

			throw new Error(`allowed_origin <= ${error.message}\n`);

		}else{

			throw new Error("allowed_origin <= An error occured\n");
		}
	}
}