"use client";

import dynamic from "next/dynamic";
import "react-quill-new/dist/quill.snow.css";




/********************************************************
 *
 *  Référence :
 *         - https://quilljs.com/docs/api#editor
 *         - https://quilljs.com/docs/modules/toolbar
 *
 * ******************************************************/


const ReactQuill = dynamic(() => import("react-quill-new"), { ssr: false });

type DocEditorProps = {
    html: string;
    setHtml: React.Dispatch<React.SetStateAction<string>>;
};

export default function DocEditor({ html, setHtml }: DocEditorProps) {

    const modules = {
        toolbar: [
            [{ font: [] }, { size: [] }],
            [{ header: [1, 2, 3, 4, false] }],
            ["bold", "italic", "underline", "strike"],
            [{ color: [] }, { background: [] }],
            [{ script: "sub" }, { script: "super" }],
            ["blockquote", "code-block"],
            [{ list: "ordered" }, { list: "bullet" }, { indent: "-1" }, { indent: "+1" }],
            [{ direction: "rtl" }, { align: [] }],
            ["link", "image", "video"],
            ["clean"]
        ]
    };

    return (
        <div>
        <ReactQuill modules={modules} theme="snow" style={{ height: "550px" }} value={html} onChange={setHtml}/>
        </div>
    );
}
