

/**************************************************************************

	Fonctions pour générer du code css pour le pipeline
	Notion API => HTML & CSS => Puppeteer => PDF 

**************************************************************************/

/*****************************************************************************************
 * 
 * 
 * 
 * 	Référence : 
 * 		- https://www.geeksforgeeks.org/web-templates/design-a-google-chrome-page-template-using-html-and-css/
 * 		- https://developers.google.com/workspace/add-ons/guides/css?hl=fr
 * 		- https://github.com/css-modules/css-modules
 * 
 *****************************************************************************************/

export function getCssTemplateGenPDF() : string {

	return `
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    width: 210mm;
    min-height: 297mm;

    margin: 0 auto;
    padding: 15mm;

    background: white;

    font-family: Inter, Arial, sans-serif;
    text-align: justify;

    display: flex;
    flex-direction: column;
    gap: 18px;
}


h1{

}

h2{

}

h3{

}
h4{

}

p{

}

.grid {
	display        : grid;
	grid-css-columns: repeat(auto-fill, minmax(320px, 1fr));
	gap            : 15px;
}

.card {
	background     : white;
	border-radius  : 18px;
	padding        : 25px;
	box-shadow     : 0 8px 25px rgba(0, 0, 0, 0.08);
	transition     : all 0.25s ease;
	border         : 1px solid black;
}

.card:hover {
	transform      : translateY(-4px);
	box-shadow     : 0 12px 35px rgba(0, 0, 0, 0.20);
}

.header {
	display        : flex;
	justify-content: space-between;
	align-items    : center;
	margin-bottom  : 25px;
}

.name {
	font-size      : 15px;
	font-weight    : 700;
	color          : black;
}

.status {
	padding        : 8px 8px;
	border-radius  : 90px;
	font-size      : 12px;
	font-weight    : 600;
	background     : lightblue;
}

.info {
	display        : flex;
	flex-direction : column;
	gap            : 15px;
}

.row {
	display        : flex;
	gap            : 15px;
	color          : black;
}
.label {
	min-width      : 70px;
	font-weight    : 600;
	color          : lightslategrey;
}
.gridTable {
	display        : grid;
	grid-css-columns: repeat(auto-fill, minmax(320px, 1fr));
	gap            : 15px;
	place-items    : center;
}

.cardTable {
	background     : white;
	border-radius  : 18px;
	padding        : 25px;
	box-shadow     : 0 8px 25px rgba(0, 0, 0, 0.08);
	transition     : all 0.25s ease;
	border         : 1px solid black;
	display        : flex;
	gap            : 15px;
	padding        : 40px;
}

.infoTable {
	display        : flex;
	flex-direction : column;
	gap            : 15px;
}

.rowTable {
	display        : flex;
	gap            : 15px;
	color          : black;
}
.labelTable {
	min-width      : 70px;
	font-weight    : 600;
	color          : lightslategrey;
}
.columns {
	display        : flex;
	gap            : 25px;
}

column {
	border         : 1px solid;
	border-radius  : 5px;
	padding        : 15px;
}

.children_P {

	margin-left    : 2rem;
}

.content_P{
	display        : flex;
	flex-direction : column;
	gap            : 15px;
}


/*
	Permet de garder le contenu du parent ensemble sur la même page.

	Note : Tester la robustesse.
*/
.block_P > .parent_P {
    break-inside: avoid;
}
`;

}
