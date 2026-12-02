"use client";
import {useEffect} from "react";
import {useParams,useRouter} from "next/navigation";
export default function LeituraPage(){const {id}=useParams<{id:string}>();const router=useRouter();useEffect(()=>{const livro=new URLSearchParams(window.location.search).get("livro");router.replace(`/clubes/${id}${livro?"?livro="+encodeURIComponent(livro):""}`)},[id,router]);return null}
