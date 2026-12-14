"use client";

import { useState } from "react";
import styles from "./component.module.css";

type DocEditorProps = {
    html: string;
    setHtml: React.Dispatch<React.SetStateAction<string>>;
};

export default function Chat({ html, setHtml }: DocEditorProps) {

    const [prompt, setPrompt] = useState("");

    const [waitAI, setWaitAI] = useState(false);

    /*On s'assure que le contenu récupéré n'est pa vide, afin d'éviter de lancer le LLM*/
    const isHtmlEmpty = html.replace(/<[^>]*>/g, "").trim().length === 0;

    async function sendToLLM() {

        setWaitAI(true);

        if (isHtmlEmpty){
            return;
        }

        const askIA = await fetch("/api/chat", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                prompt,
                html,
            }),
        });

        const iaData = await askIA.json();

        setHtml(iaData.response);

        setWaitAI(false);
    }

    return (
        <div className={styles.chat}>
        <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className={styles.textArea}
            rows={5}
        />

        <button
            onClick={sendToLLM}
            disabled={isHtmlEmpty || waitAI}
            className={waitAI ? styles.buttonDisabled : styles.sendButton}
        >
            Send
        </button>

        </div>
    );
}
