"use client";
import {useMemo} from "react";
import {GUIDES} from "../content/guides";
import {cmsGuideCollection,newExploreGuide} from "../lib/cms-guide-presentation";
import {presentGuide,orderWebEditorialItems} from "../lib/editorial-presentation";
import {useCmsChannel} from "./use-cms-channel";
import {useWebEditorial} from "./use-web-editorial";
export function useCmsExploreGuides(){const cms=useCmsChannel("explore"),edits=useWebEditorial("explore");return useMemo(()=>cmsGuideCollection("explore",orderWebEditorialItems("explore",GUIDES,g=>g.id,edits).map(g=>presentGuide("explore",g,edits)),cms,newExploreGuide),[cms,edits]);}
