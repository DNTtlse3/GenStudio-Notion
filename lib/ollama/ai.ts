

interface AI_Code{

	html: string;
	css : string;
}


export function retrieveJSON<T>(input : string) {

	const debut = input.indexOf("{");
	const end = input.lastIndexOf("}");

	if((debut === -1) || (end === -1)) {

		throw new Error("Cannot find a JSON!");
	}

	return JSON.parse(input.slice(debut, end +1)) as T;
}


export async function AI_ImproveDoc(html : string, css : string) : Promise<AI_Code> {

	const prompt = `
		Tu es un expert HTML, CSS, UX et génération PDF.

		Objectifs :

			- Conserver tout le contenu.
			- Corriger le HTML invalide.
			- Simplifier les div inutiles.
			- Améliorer la structure sémantique.
			- Optimiser le rendu PDF Puppeteer.
			- Améliorer la lisibilité.
			- Conserver les classes existantes lorsque possible.
			- Retourner uniquement du JSON valide.

		Format attendu :

			{
    			"html": "...",
    			"css": "..."
			}

		HTML :

			${html}

		CSS :

		${css}
	`;

	const askAI = await fetch(
		"http://127.0.0.1:11434/api/generate",
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                model: "qwen2.5:14b",
                prompt,
                stream: false
            })
        }
    );

	if(!askAI.ok){

		throw new Error(`AI_ImproveDoc <= Ollama error : ${askAI.status}\n`);
	}

    const responseAI = await askAI.json();

    if(!responseAI.response){

    	throw new Error("AI_ImproveDoc <= The ollama response is invalid\n");
    }

    return retrieveJSON<AI_Code>(responseAI.response);

}

