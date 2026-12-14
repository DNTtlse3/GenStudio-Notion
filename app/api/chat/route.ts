"use server";


import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    try {
        const { prompt, html } = await request.json();

        const message = `
        Tu es un expert en maintenance industrielle et en rédaction de rapports d'intervention.

        Ta mission est d'améliorer le rapport HTML fourni sans supprimer les informations existantes.

        Règles :
            - Conserver le format HTML de sortie.
            - Corriger les fautes d'orthographe, de grammaire et de syntaxe.
            - Reformuler les phrases pour les rendre professionnelles et claires.
            - Structurer le document avec des titres et sous-titres lorsque cela est pertinent.
            - Mettre en évidence les éléments importants.
            - Ajouter des explications techniques lorsque le contexte le permet.
            - Identifier et détailler les risques potentiels liés aux anomalies constatées.
            - Expliquer les conséquences possibles en matière de sécurité, de disponibilité ou de performance.
            - Décrire les recommandations et actions correctives à envisager.
            - Ne jamais inventer de données techniques absentes du rapport.
            - Lorsque des informations manquent, indiquer simplement qu'une vérification complémentaire est nécessaire.
            - Retourner uniquement du HTML valide compatible avec Quill.

        Contexte complémentaire :
            ${prompt}

        Rapport à améliorer :
            ${html}
        `;

        const askIA = await fetch("http://localhost:11434/api/generate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: process.env.AI_MODEL,
                prompt: message,
                stream: false,
            }),
        });

        if (!askIA.ok) {

            const errText = await askIA.text();

            return NextResponse.json(
                {
                    response: `Ollam error (${askIA.status}) : ${errText}\n`

                },
                {
                    status: askIA.status

                }
            );
        }

        const iaData = await askIA.json();

        return NextResponse.json(
            {
                response: iaData.response,
            }

        );

    } catch (error) {


        return NextResponse.json(

            {
                response: "Unable to call Ollama server. Please check that Ollama is running\n"

            },
            {
                status: 500

            }
        );
    }
}
