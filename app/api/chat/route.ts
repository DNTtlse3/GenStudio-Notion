"use server";


import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
    try {
        const { prompt, html } = await request.json();

        const message =
        `


            Consigne de l'utilisateur :
                ${prompt}

            Contenu source à mettre en forme :
                ${html}
        `;

        const askIA = await fetch("http://localhost:11434/api/generate", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                model: "gemma3:4b",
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
