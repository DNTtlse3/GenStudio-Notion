"use server";

import { NextRequest, NextResponse } from "next/server";
import { get_session } from "@/lib/session";

export async function POST(request : NextRequest, { params } : { params : Promise<{ id : string }>}){

	const session = await get_session();

	if(!session){
		return NextResponse.json(
			{ error: "Unauthorized."},
			{ status: 401}
		);
	}

	const { id } = await params;

	return NextResponse.json({
		success : true,
		id : id
	});

}