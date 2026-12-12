import dotenv from "dotenv";


/*
 Rappel :
  Pour les test avec vitest, puisque les varialbes d'environment
  qui sont dans env.local ne sont pas chargés automatiquement. ce
  qui est évite de faire gronder nodeJs.

Motif : Si jamais Vitest, premier indice de recherche
*/

dotenv.config({
    path: ".env.local"
});

/*=======================================================================================*/

export function get_env(name : string){

    const env = process.env[name];

    if(!env){

        throw new Error(`get_env <= [${name} -> Status : Cannot find]\n`);
    }

    return env;
}

/*=======================================================================================*/

export function app_url() : string {

    /*
        Si jamais il y 'a un "/" à la fin de APP_URL on l'enléve
    */
    return get_env("APP_URL").replace(/\/$/,"");
}

/*=======================================================================================*/
